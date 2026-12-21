import { AppDataSource } from "../../lib/config/db.js";
import type { EntityManager } from "typeorm";
import { Payment, PaymentStatus } from "../../lib/entities/Payments.js";
import { Rental, RentalStatus } from "../../lib/entities/Rental.js";
import type {
  CreatePaymentInput,
  ListPaymentsQuery,
} from "./payment.schema.js";
import { emitEvent } from "../../lib/events/outbox.js";

const paymentRepository = AppDataSource.getRepository(Payment);

const createError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

// CREATE PAYMENT (also retries a failed payment on the same row)
export const createPayment = (user_id: number, data: CreatePaymentInput) =>
  AppDataSource.transaction(async (em: EntityManager) => {
    // The rental row is the lock for a booking and its payment (updateRentalStatus and  updatePaymentStatus lock it first too, so they can never deadlock). The user_id condition also proves the rental belongs to the caller.
    const rental = await em
      .createQueryBuilder(Rental, "rental")
      .setLock("pessimistic_write")
      .where("rental.rental_id = :rental_id AND rental.user_id = :user_id", {
        rental_id: data.rental_id,
        user_id,
      })
      .getOne();
    if (!rental) throw createError("Rental not found", 404);

    if (
      rental.status !== RentalStatus.PENDING &&
      rental.status !== RentalStatus.CONFIRMED
    ) {
      throw createError(
        "Payment is only allowed for pending or confirmed rentals",
        409,
      );
    }

    const existing = await em.findOne(Payment, {
      where: { rental: { rental_id: rental.rental_id } },
    });
    if (existing && existing.payment_status !== PaymentStatus.FAILED) {
      throw createError("A payment already exists for this rental", 409);
    }

    // Earlier failed attempts stay visible in audit_logs
    const payment =
      existing ?? em.create(Payment, { rental, amount: rental.total_amount });
    payment.payment_method = data.payment_method;
    payment.payment_status = PaymentStatus.PENDING;
    payment.paid_at = null;
    await em.save(payment);

    if (!existing) {
      await emitEvent(em, "PaymentCreated", payment.payment_id);
    }
    return payment;
  });

// LIST PAYMENTS: staff list and "my payments" use this one function.
// Pass user_id for a customer (own payments only); leave it out for Staff/Admin.
export const getPayments = async (
  q: ListPaymentsQuery & { payment_id?: number },
  user_id?: number,
) => {
  const qb = paymentRepository
    .createQueryBuilder("payment")
    .leftJoinAndSelect("payment.rental", "rental")
    .leftJoinAndSelect("rental.car", "car")
    .orderBy("payment.created_at", "DESC")
    .addOrderBy("payment.payment_id", "DESC")
    .skip((q.page - 1) * q.limit)
    .take(q.limit);

  // Staff also see who paid; only safe columns are selected (never the password)
  if (!user_id) {
    qb.leftJoin("rental.user", "user").addSelect([
      "user.user_id",
      "user.first_name",
      "user.last_name",
      "user.email",
      "user.phone",
    ]);
  }

  const filters: [column: string, value: unknown][] = [
    ["payment.payment_id", q.payment_id],
    ["payment.payment_status", q.payment_status],
    ["payment.payment_method", q.payment_method],
    ["payment.rental_id", q.rental_id],
    ["rental.user_id", user_id],
  ];
  filters.forEach(([column, value], i) => {
    if (value !== undefined)
      qb.andWhere(`${column} = :f${i}`, { [`f${i}`]: value });
  });

  const [payments, total] = await qb.getManyAndCount();

  return {
    payments,
    pagination: {
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.ceil(total / q.limit),
    },
  };
};

// GET ONE PAYMENT by payment_id (staff) or rental_id (customer; user_id limits it to their own)
export const getPayment = async (
  filter: { payment_id?: number; rental_id?: number },
  user_id?: number,
) => {
  const { payments } = await getPayments(
    { page: 1, limit: 1, ...filter },
    user_id,
  );
  if (!payments[0]) throw createError("Payment not found", 404);
  return payments[0];
};

// UPDATE PAYMENT STATUS (verify / fail / refund) and keep the rental in step

export const updatePaymentStatus = (
  payment_id: number,
  status: PaymentStatus,
) =>
  AppDataSource.transaction(async (em: EntityManager) => {
    // Initial read: identify the rental whose row must be locked first.
    const existing = await em.findOne(Payment, {
      where: { payment_id },
      relations: { rental: true },
    });

    if (!existing) throw createError("Payment not found", 404);

    // Always lock rental first.
    const rental = await em
      .createQueryBuilder(Rental, "rental")
      .setLock("pessimistic_write")
      .where("rental.rental_id = :rental_id", {
        rental_id: existing.rental.rental_id,
      })
      .getOne();

    if (!rental) throw createError("Rental not found", 404);

    // Re-read and lock payment after acquiring the rental lock.
    const payment = await em.findOne(Payment, {
      where: { payment_id },
      lock: { mode: "pessimistic_write" },
    });

    if (!payment) throw createError("Payment not found", 404);

    const allowed: Record<PaymentStatus, PaymentStatus[]> = {
      [PaymentStatus.PENDING]: [PaymentStatus.COMPLETED, PaymentStatus.FAILED],
      [PaymentStatus.COMPLETED]: [PaymentStatus.REFUNDED],
      [PaymentStatus.FAILED]: [],
      [PaymentStatus.REFUNDED]: [],
    };

    if (!allowed[payment.payment_status].includes(status)) {
      throw createError(
        `Cannot change payment status from ${payment.payment_status} to ${status}`,
        409,
      );
    }

    const notStarted =
      rental.status === RentalStatus.PENDING ||
      rental.status === RentalStatus.CONFIRMED;

    if (status !== PaymentStatus.FAILED && !notStarted) {
      throw createError(
        `Rental is ${rental.status}, so this payment can no longer be changed to ${status}`,
        409,
      );
    }

    // Update payment.
    payment.payment_status = status;
    if (status === PaymentStatus.COMPLETED) {
      payment.paid_at = new Date();
    }
    await em.save(payment);

    // Keep rental status consistent with payment status.
    if (
      status === PaymentStatus.COMPLETED &&
      rental.status === RentalStatus.PENDING
    ) {
      rental.status = RentalStatus.CONFIRMED;
      await em.save(rental);

      await emitEvent(em, "RentalConfirmed", rental.rental_id);
    }

    if (status === PaymentStatus.REFUNDED) {
      rental.status = RentalStatus.CANCELLED;
      await em.save(rental);
    }

    // Publish payment events inside the same transaction.
    if (status === PaymentStatus.COMPLETED) {
      await emitEvent(em, "PaymentCompleted", payment.payment_id);
    }

    if (status === PaymentStatus.FAILED) {
      await emitEvent(em, "PaymentFailed", payment.payment_id);
    }

    if (status === PaymentStatus.REFUNDED) {
      await emitEvent(em, "PaymentRefunded", payment.payment_id);
      await emitEvent(em, "RentalCancelled", rental.rental_id);
    }

    // Publish rental confirmation when payment confirms a pending rental.
    if (
      status === PaymentStatus.COMPLETED &&
      rental.status === RentalStatus.CONFIRMED
    ) {
      await emitEvent(em, "RentalConfirmed", rental.rental_id);
    }

    return Object.assign(payment, { rental });
  });

// STATS: one grouped query for both dashboards (user_id given = customer, otherwise business-wide)
export const getPaymentStats = async (user_id?: number) => {
  const qb = paymentRepository
    .createQueryBuilder("payment")
    .leftJoin("payment.rental", "rental")
    .select("payment.payment_status", "status")
    .addSelect("COUNT(*)::int", "count")
    .addSelect("COALESCE(SUM(payment.amount), 0)", "amount")
    .groupBy("payment.payment_status");
  if (user_id) qb.where("rental.user_id = :user_id", { user_id });

  const rows = await qb.getRawMany<{
    status: PaymentStatus;
    count: number;
    amount: string;
  }>();
  const by = Object.fromEntries(rows.map((r) => [r.status, r]));

  return {
    totalPayments: rows.reduce((sum, r) => sum + r.count, 0),
    pendingPayments: by[PaymentStatus.PENDING]?.count ?? 0,
    completedPayments: by[PaymentStatus.COMPLETED]?.count ?? 0,
    failedPayments: by[PaymentStatus.FAILED]?.count ?? 0,
    refundedPayments: by[PaymentStatus.REFUNDED]?.count ?? 0,
    totalPaid: by[PaymentStatus.COMPLETED]?.amount ?? "0.00",
    totalRefunded: by[PaymentStatus.REFUNDED]?.amount ?? "0.00",
  };
};
