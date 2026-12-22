import { AppDataSource } from "../../lib/config/db.js";
import type { EntityManager } from "typeorm";

import { Rental, RentalStatus } from "../../lib/entities/Rental.js";
import { Car, CarStatus } from "../../lib/entities/Car.js";
import { Payment, PaymentStatus } from "../../lib/entities/Payments.js";
import type { CreateRentalInput, ListRentalsQuery } from "./rental.schema.js";
import { emitEvent } from "../../lib/events/outbox.js";
import { runWithTransactionRetry } from "../../lib/events/transactionRetry.js";
const rentalRepository = AppDataSource.getRepository(Rental);

const createError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

// CREATE RENTAL
export const createRental = (user_id: number, data: CreateRentalInput) =>
  runWithTransactionRetry(async (em: EntityManager) => {
    // Same row lock the car module takes, so a booking can't interleave with a car edit or delete
    const car = await em.findOne(Car, {
      where: { car_id: data.car_id },
      lock: { mode: "pessimistic_write" },
    });
    if (!car) throw createError("Car not found", 404);
    if (car.status === CarStatus.MAINTENANCE)
      throw createError("Car is not available for rental", 409);

    const days =
      (Date.parse(data.end_date) - Date.parse(data.start_date)) / 86_400_000 +
      1;

    // Overlapping bookings are rejected by the DB exclusion constraint (the error handler turns it into a 409)
    const rental = await em.save(
      em.create(Rental, {
        user: { user_id },
        car,
        start_date: data.start_date,
        end_date: data.end_date,
        total_amount: (Number(car.daily_rate) * days).toFixed(2),
        status: RentalStatus.PENDING,
      }),
    );

    // Same transaction: a booking never exists without its payment, and if either insert
    // fails (or the event write fails) both roll back together.
    const payment = await em.save(
      em.create(Payment, {
        rental: { rental_id: rental.rental_id },
        amount: rental.total_amount,
        payment_method: data.payment_method,
        payment_status: PaymentStatus.PENDING,
        paid_at: null,
      }),
    );

    await emitEvent(em, "RentalCreated", rental.rental_id);
    await emitEvent(em, "PaymentCreated", payment.payment_id);
    return {
      rental: {
        rental_id: rental.rental_id,
        start_date: rental.start_date,
        end_date: rental.end_date,
        total_amount: rental.total_amount,
        status: rental.status,
      },
      payment: {
        payment_id: payment.payment_id,
        amount: payment.amount,
        payment_status: payment.payment_status,
        paid_at: payment.paid_at,
      },
    };
  });

export const getRentals = async (
  q: ListRentalsQuery & { rental_id?: number },
  user_id?: number,
) => {
  const qb = rentalRepository
    .createQueryBuilder("rental")
    .leftJoinAndSelect("rental.car", "car")
    .leftJoinAndSelect("rental.payment", "payment")
    .orderBy("rental.created_at", "DESC")
    .addOrderBy("rental.rental_id", "DESC")
    .skip((q.page - 1) * q.limit)
    .take(q.limit);

  // Staff also see who rented; only safe columns are selected (never the password)
  if (!user_id) {
    qb.leftJoin("rental.user", "user").addSelect([
      "user.user_id",
      "user.first_name",
      "user.last_name",
      "user.email",
      "user.phone",
    ]);
  }

  const filters = {
    rental_id: q.rental_id,
    status: q.status,
    car_id: q.car_id,
    user_id: user_id ?? q.user_id,
  };
  for (const [column, value] of Object.entries(filters)) {
    if (value !== undefined)
      qb.andWhere(`rental.${column} = :${column}`, { [column]: value });
  }

  const [rentals, total] = await qb.getManyAndCount();

  return {
    rentals,
    pagination: {
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.ceil(total / q.limit),
    },
  };
};

// GET ONE RENTAL (user_id given = customer, may only see their own)
export const getRentalById = async (rental_id: number, user_id?: number) => {
  const { rentals } = await getRentals(
    { page: 1, limit: 1, rental_id },
    user_id,
  );
  if (!rentals[0]) throw createError("Rental not found", 404);
  return rentals[0];
};

// UPDATE STATUS: staff move any rental along; a customer (customer_id given) can only cancel their own
export const updateRentalStatus = (
  rental_id: number,
  status: RentalStatus,
  customer_id?: number,
) =>
  runWithTransactionRetry(async (em: EntityManager) => {
    const qb = em
      .createQueryBuilder(Rental, "rental")
      .setLock("pessimistic_write")
      .where("rental.rental_id = :rental_id", { rental_id });
    if (customer_id)
      qb.andWhere("rental.user_id = :customer_id", { customer_id });

    const rental = await qb.getOne();
    if (!rental) throw createError("Rental not found", 404);

    const allowed: Record<RentalStatus, RentalStatus[]> = {
      [RentalStatus.PENDING]: [RentalStatus.CONFIRMED, RentalStatus.CANCELLED],
      [RentalStatus.CONFIRMED]: [RentalStatus.ACTIVE, RentalStatus.CANCELLED],
      [RentalStatus.ACTIVE]: [RentalStatus.COMPLETED],
      [RentalStatus.COMPLETED]: [],
      [RentalStatus.CANCELLED]: [],
    };
    if (!allowed[rental.status].includes(status)) {
      throw createError(
        `Cannot change rental status from ${rental.status} to ${status}`,
        409,
      );
    }

    // Keep rental and payment consistent
    const payment =
      status === RentalStatus.ACTIVE || status === RentalStatus.CANCELLED
        ? await em.findOne(Payment, {
            where: { rental: { rental_id } },
            lock: { mode: "pessimistic_write" },
          })
        : null;

    if (
      status === RentalStatus.ACTIVE &&
      payment?.payment_status !== PaymentStatus.COMPLETED
    ) {
      throw createError(
        "Payment must be completed before the car is picked up",
        409,
      );
    }
    // Cancelling closes the payment: paid money is refunded, an unpaid attempt is marked failed
    if (status === RentalStatus.CANCELLED && payment) {
      if (payment.payment_status === PaymentStatus.COMPLETED) {
        payment.payment_status = PaymentStatus.REFUNDED;
        await em.save(payment);
        await emitEvent(em, "PaymentRefunded", payment.payment_id);
      } else if (payment.payment_status === PaymentStatus.PENDING) {
        payment.payment_status = PaymentStatus.FAILED;
        await em.save(payment);
        await emitEvent(em, "PaymentFailed", payment.payment_id);
      }
    }

    rental.status = status;
    await em.save(rental);
    if (status === RentalStatus.CONFIRMED)
      await emitEvent(em, "RentalConfirmed", rental_id);

    if (status === RentalStatus.CANCELLED) {
      await emitEvent(em, "RentalCancelled", rental_id);
    }
    return rental;
  });

// STATS: one grouped query for both dashboards (user_id given = customer, otherwise business-wide)
export const getRentalStats = async (user_id?: number) => {
  const qb = rentalRepository
    .createQueryBuilder("rental")
    .select("rental.status", "status")
    .addSelect("COUNT(*)::int", "count")
    .groupBy("rental.status");
  if (user_id) qb.where("rental.user_id = :user_id", { user_id });

  const rows = await qb.getRawMany<{ status: RentalStatus; count: number }>();
  const counts = Object.fromEntries(rows.map((r) => [r.status, r.count]));

  return {
    totalRentals: rows.reduce((sum, r) => sum + r.count, 0),
    pendingRentals: counts[RentalStatus.PENDING] ?? 0,
    confirmedRentals: counts[RentalStatus.CONFIRMED] ?? 0,
    activeRentals: counts[RentalStatus.ACTIVE] ?? 0,
    completedRentals: counts[RentalStatus.COMPLETED] ?? 0,
    cancelledRentals: counts[RentalStatus.CANCELLED] ?? 0,
  };
};
