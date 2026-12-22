import { AppDataSource } from "../../lib/config/db.js";
import { Car, CarStatus } from "../../lib/entities/Car.js";
import { Rental } from "../../lib/entities/Rental.js";
import type { EntityManager } from "typeorm";
import type {
  CreateCarInput,
  UpdateCarInput,
  ListCarsQuery,
} from "./car.schema.js";
import { runWithTransactionRetry } from "../../lib/events/transactionRetry.js";

const carRepository = AppDataSource.getRepository(Car);

const createError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

//PostgreSQL Full-Text Search using tsvector, to_tsquery/websearch_to_tsquery, and a GIN index.
const FILTERS: Record<string, string> = {
  search: `to_tsvector(
    'english',
    coalesce(car.brand, '') || ' ' ||
    coalesce(car.model, '') || ' ' ||
    coalesce(car.specifications:: text, '')
  ) @@ websearch_to_tsquery('english', :search)`,
  status: "car.status = :status",
  brand: "LOWER(car.brand) = LOWER(:brand)",
  year_from: "car.year >= :year_from",
  year_to: "car.year <= :year_to",
  min_price: "car.daily_rate >= :min_price",
  max_price: "car.daily_rate <= :max_price",
};

// Locks the car row (the same lock createRental takes) so edits can't interleave with bookings
const lockCar = async (em: EntityManager, carId: number) => {
  const car = await em.findOne(Car, {
    where: { car_id: carId },
    lock: { mode: "pessimistic_write" },
  });
  if (!car) throw createError("Car not found", 404);
  return car;
};

// Same statuses as the DB overlap constraint; rentals that have already ended don't count
const assertNoLiveRentals = async (
  em: EntityManager,
  carId: number,
  message: string,
) => {
  const live = await em
    .createQueryBuilder(Rental, "rental")
    .where("rental.car_id = :carId", { carId })
    .andWhere("rental.status IN ('Pending', 'Confirmed', 'Active')")
    .andWhere("rental.end_date >= CURRENT_DATE")
    .getCount();

  if (live) throw createError(message, 409);
};

// GET ALL CARS
export const getAllCars = async (q: ListCarsQuery, isStaff: boolean) => {
  const qb = carRepository.createQueryBuilder("car");

  if (!isStaff) {
    qb.where("car.status <> 'Maintenance'");
  }

  for (const [key, sql] of Object.entries(FILTERS)) {
    const value = (q as Record<string, unknown>)[key];
    if (value !== undefined) qb.andWhere(sql, { [key]: value });
  }

  // Date-based availability: not in Maintenance and no live rental overlapping the range
  if (q.available_from && q.available_to) {
    qb.andWhere("car.status = 'Available'").andWhere(
      `NOT EXISTS (
        SELECT 1 FROM rentals r
        WHERE r.car_id = car.car_id
          AND r.status IN ('Pending', 'Confirmed', 'Active')
          AND r.start_date <= :available_to
          AND r.end_date >= :available_from
      )`,
      { available_from: q.available_from, available_to: q.available_to },
    );
  }

  // sort_by is already restricted to 4 column names by the zod schema
  const [cars, total] = await qb
    .orderBy(`car.${q.sort_by}`, q.order === "asc" ? "ASC" : "DESC")
    .addOrderBy("car.car_id", "ASC") // stable paging when sort values tie
    .skip((q.page - 1) * q.limit)
    .take(q.limit)
    .getManyAndCount();

  return {
    cars,
    pagination: {
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.ceil(total / q.limit),
    },
  };
};

export const getCarById = async (carId: number, isStaff = true) => {
  const car = await carRepository.findOne({ where: { car_id: carId } });
  if (!car || (!isStaff && car.status === CarStatus.MAINTENANCE))
    throw createError("Car not found", 404);
  return car;
};

export const createCar = (data: CreateCarInput) =>
  carRepository.save(carRepository.create(data));

export const updateCar = (carId: number, data: UpdateCarInput) =>
  runWithTransactionRetry(async (em) => {
    const car = await lockCar(em, carId);

    if (car.version !== data.version) {
      throw createError(
        "Car has been updated by someone else. Please refresh and try again.",
        409,
      );
    }

    if (data.status === CarStatus.MAINTENANCE) {
      await assertNoLiveRentals(
        em,
        carId,
        "Cancel or complete this car's rentals before putting it in Maintenance",
      );
    }

    const { version, ...updates } = data;

    return em.save(Object.assign(car, updates));
  });

// SOFT DELETE CAR
export const deleteCar = (carId: number) =>
  AppDataSource.transaction(async (em) => {
    const car = await lockCar(em, carId);
    await assertNoLiveRentals(
      em,
      carId,
      "Cancel or complete this car's rentals before deleting it",
    );
    await em.softRemove(car);
    return { message: "Car deleted successfully" };
  });

// RESTORE SOFT-DELETED CAR
export const restoreCar = async (carId: number) => {
  const car = await carRepository.findOne({
    where: { car_id: carId },
    withDeleted: true,
  });
  if (!car) throw createError("Car not found", 404);
  if (!car.deleted_at) throw createError("Car is not deleted", 400);

  await AppDataSource.transaction((em) => em.restore(Car, carId));
  return getCarById(carId);
};
