import { AppDataSource } from "../../lib/config/db.js";
import { Car, CarStatus } from "../../lib/entities/Car.js";

const carRepository = AppDataSource.getRepository(Car);

interface CreateCarInput {
  brand: string;
  model: string;
  year: number;
  registration_number: string;
  daily_rate: string;
  specifications?: Record<string, unknown>;
}

interface UpdateCarInput {
  brand?: string;
  model?: string;
  year?: number;
  registration_number?: string;
  daily_rate?: string;
  status?: CarStatus;
  specifications?: Record<string, unknown>;
}

interface GetCarsOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: CarStatus;
}

const createError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

// GET ALL CARS
export const getAllCars = async (options: GetCarsOptions) => {
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(100, Math.max(1, options.limit || 10));
  const skip = (page - 1) * limit;

  const query = carRepository.createQueryBuilder("car");

  if (options.search) {
    query.andWhere(
      `(
        car.brand ILIKE :search OR
        car.model ILIKE :search OR
        car.registration_number ILIKE :search
      )`,
      { search: `%${options.search}%` },
    );
  }

  if (options.status) {
    query.andWhere("car.status = :status", {
      status: options.status,
    });
  }

  const [cars, total] = await query
    .orderBy("car.created_at", "DESC")
    .skip(skip)
    .take(limit)
    .getManyAndCount();

  return {
    cars,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET CAR BY ID
export const getCarById = async (carId: number) => {
  const car = await carRepository.findOne({
    where: { car_id: carId },
  });

  if (!car) {
    throw createError("Car not found", 404);
  }

  return car;
};

// CREATE CAR
export const createCar = async (data: CreateCarInput) => {
  const existingCar = await carRepository.findOne({
    where: {
      registration_number: data.registration_number,
    },
  });

  if (existingCar) {
    throw createError("Registration number already exists", 409);
  }

  const car = carRepository.create({
    ...data,
    status: CarStatus.AVAILABLE,
  });

  return await carRepository.save(car);
};

// UPDATE CAR
export const updateCar = async (carId: number, data: UpdateCarInput) => {
  const car = await getCarById(carId);

  if (car.status === CarStatus.RENTED) {
    throw createError("Cannot update a currently rented car", 400);
  }

  if (data.registration_number) {
    const existingCar = await carRepository.findOne({
      where: {
        registration_number: data.registration_number,
      },
    });

    if (existingCar && existingCar.car_id !== carId) {
      throw createError("Registration number already exists", 409);
    }
  }

  Object.assign(car, data);

  return await carRepository.save(car);
};

// SOFT DELETE CAR
export const deleteCar = async (carId: number) => {
  const car = await getCarById(carId);

  if (car.status === CarStatus.RENTED) {
    throw createError("Cannot delete a currently rented car", 400);
  }

  await carRepository.softRemove(car);

  return { message: "Car deleted successfully" };
};

// RESTORE SOFT-DELETED CAR
export const restoreCar = async (carId: number) => {
  const car = await carRepository.findOne({
    where: { car_id: carId },
    withDeleted: true,
  });

  if (!car) {
    throw createError("Car not found", 404);
  }

  if (!car.deleted_at) {
    throw createError("Car is not deleted", 400);
  }

  await carRepository.restore(carId);

  return getCarById(carId);
};
