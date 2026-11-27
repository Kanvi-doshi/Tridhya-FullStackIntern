import { AppDataSource } from "../../lib/config/db.js";
import { Rental, RentalStatus } from "../../lib/entities/Rental.js";
import { Car } from "../../lib/entities/Car.js";
import { User } from "../../lib/entities/User.js";

const rentalRepository = AppDataSource.getRepository(Rental);

// Create rental
export const createRental = async (
  user_id: number,
  data: {
    car_id: number;
    start_date: string;
    end_date: string;
  },
) => {
  const queryRunner = AppDataSource.createQueryRunner();

  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    const user = await queryRunner.manager.findOne(User, {
      where: { user_id },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const car = await queryRunner.manager.findOne(Car, {
      where: { car_id: data.car_id },
      lock: { mode: "pessimistic_write" },
    });

    if (!car) {
      throw new Error("Car not found");
    }

    if (car.status !== "Available") {
      throw new Error("Car is not available for rental");
    }

    const overlappingRental = await queryRunner.manager
      .createQueryBuilder(Rental, "rental")
      .where("rental.car_id = :car_id", {
        car_id: data.car_id,
      })
      .andWhere("rental.status IN (:...statuses)", {
        statuses: [
          RentalStatus.PENDING,
          RentalStatus.CONFIRMED,
          RentalStatus.ACTIVE,
        ],
      })
      .andWhere(
        `rental.start_date <= :end_date
         AND rental.end_date >= :start_date`,
        {
          start_date: data.start_date,
          end_date: data.end_date,
        },
      )
      .getOne();

    if (overlappingRental) {
      throw new Error("Car is already booked for these dates");
    }

    const startDate = new Date(`${data.start_date}T00:00:00Z`);
    const endDate = new Date(`${data.end_date}T00:00:00Z`);

    const totalDays =
      Math.floor(
        (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24),
      ) + 1;

    const totalAmount = (Number(car.daily_rate) * totalDays).toFixed(2);

    const rental = queryRunner.manager.create(Rental, {
      user,
      car,
      start_date: data.start_date,
      end_date: data.end_date,
      total_amount: totalAmount,
      status: RentalStatus.PENDING,
    });

    const savedRental = await queryRunner.manager.save(Rental, rental);

    await queryRunner.commitTransaction();

    return await rentalRepository.findOne({
      where: { rental_id: savedRental.rental_id },
      relations: {
        user: true,
        car: true,
      },
    });
  } catch (error) {
    await queryRunner.rollbackTransaction();

    if (
      error instanceof Error &&
      error.message.includes("EXCL_rentals_no_overlap")
    ) {
      throw new Error("Car is already booked for these dates");
    }

    throw error;
  } finally {
    await queryRunner.release();
  }
};

// Get logged-in user's rentals
export const getMyRentals = async (user_id: number) => {
  return await rentalRepository.find({
    where: {
      user: { user_id },
    },
    relations: {
      car: true,
      payment: true,
    },
    order: {
      created_at: "DESC",
    },
  });
};

// Get rental by ID
export const getRentalById = async (rental_id: number) => {
  return await rentalRepository.findOne({
    where: { rental_id },
    relations: {
      user: true,
      car: true,
      payment: true,
    },
  });
};

// Get all rentals (Admin / Staff)
export const getAllRentals = async () => {
  return await rentalRepository.find({
    relations: {
      user: true,
      car: true,
      payment: true,
    },
    order: {
      created_at: "DESC",
    },
  });
};

// Get rental history
export const getRentalHistory = async (user_id: number) => {
  return await rentalRepository.find({
    where: {
      user: { user_id },
      status: RentalStatus.COMPLETED,
    },
    relations: {
      car: true,
      payment: true,
    },
    order: {
      end_date: "DESC",
    },
  });
};

// Update rental status (Admin / Staff)
export const updateRentalStatus = async (
  rental_id: number,
  status: RentalStatus,
) => {
  const rental = await rentalRepository.findOne({
    where: { rental_id },
  });

  if (!rental) {
    throw new Error("Rental not found");
  }

  const allowedTransitions: Record<RentalStatus, RentalStatus[]> = {
    [RentalStatus.PENDING]: [RentalStatus.CONFIRMED, RentalStatus.CANCELLED],
    [RentalStatus.CONFIRMED]: [RentalStatus.ACTIVE, RentalStatus.CANCELLED],
    [RentalStatus.ACTIVE]: [RentalStatus.COMPLETED],
    [RentalStatus.COMPLETED]: [],
    [RentalStatus.CANCELLED]: [],
  };

  if (!allowedTransitions[rental.status].includes(status)) {
    throw new Error(
      `Cannot change rental status from ${rental.status} to ${status}`,
    );
  }

  rental.status = status;

  return await rentalRepository.save(rental);
};

// Cancel rental (Customer)
export const cancelRental = async (rental_id: number, user_id: number) => {
  const rental = await rentalRepository.findOne({
    where: {
      rental_id,
      user: { user_id },
    },
  });

  if (!rental) {
    throw new Error("Rental not found");
  }

  if (
    rental.status !== RentalStatus.PENDING &&
    rental.status !== RentalStatus.CONFIRMED
  ) {
    throw new Error("This rental cannot be cancelled");
  }

  rental.status = RentalStatus.CANCELLED;

  return await rentalRepository.save(rental);
};

// Customer dashboard statistics
export const getCustomerDashboardStats = async (user_id: number) => {
  const [totalRentals, activeRentals, completedRentals, pendingRentals] =
    await Promise.all([
      rentalRepository.count({
        where: { user: { user_id } },
      }),
      rentalRepository.count({
        where: {
          user: { user_id },
          status: RentalStatus.ACTIVE,
        },
      }),
      rentalRepository.count({
        where: {
          user: { user_id },
          status: RentalStatus.COMPLETED,
        },
      }),
      rentalRepository.count({
        where: {
          user: { user_id },
          status: RentalStatus.PENDING,
        },
      }),
    ]);

  return {
    totalRentals,
    activeRentals,
    completedRentals,
    pendingRentals,
  };
};

// Admin dashboard rental statistics
export const getAdminRentalStats = async () => {
  const [
    totalRentals,
    pendingRentals,
    activeRentals,
    completedRentals,
    cancelledRentals,
  ] = await Promise.all([
    rentalRepository.count(),
    rentalRepository.count({
      where: { status: RentalStatus.PENDING },
    }),
    rentalRepository.count({
      where: { status: RentalStatus.ACTIVE },
    }),
    rentalRepository.count({
      where: { status: RentalStatus.COMPLETED },
    }),
    rentalRepository.count({
      where: { status: RentalStatus.CANCELLED },
    }),
  ]);

  return {
    totalRentals,
    pendingRentals,
    activeRentals,
    completedRentals,
    cancelledRentals,
  };
};
