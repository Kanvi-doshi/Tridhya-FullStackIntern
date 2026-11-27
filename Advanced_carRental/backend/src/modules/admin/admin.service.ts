import { AppDataSource } from "../../lib/config/db.js";
import { User } from "../../lib/entities/User.js";
import { Role } from "../../lib/entities/Role.js";
import { Car, CarStatus } from "../../lib/entities/Car.js";
import { Rental, RentalStatus } from "../../lib/entities/Rental.js";
import { Payment, PaymentStatus } from "../../lib/entities/Payments.js";

const userRepository = AppDataSource.getRepository(User);
const roleRepository = AppDataSource.getRepository(Role);
const carRepository = AppDataSource.getRepository(Car);
const rentalRepository = AppDataSource.getRepository(Rental);
const paymentRepository = AppDataSource.getRepository(Payment);

const createError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

// ADMIN DASHBOARD STATISTICS
export const getDashboardStats = async () => {
  const [
    totalUsers,
    totalCars,
    totalRentals,
    totalCustomers,
    totalStaff,
    availableCars,
    rentedCars,
    maintenanceCars,
    pendingRentals,
    confirmedRentals,
    activeRentals,
    completedRentals,
    cancelledRentals,
    revenue,
    recentRentals,
  ] = await Promise.all([
    userRepository.count(),
    carRepository.count(),
    rentalRepository.count(),

    userRepository
      .createQueryBuilder("user")
      .innerJoin("user.role", "role")
      .where("role.role_name = :role", { role: "Customer" })
      .getCount(),

    userRepository
      .createQueryBuilder("user")
      .innerJoin("user.role", "role")
      .where("role.role_name = :role", { role: "Staff" })
      .getCount(),

    carRepository.count({
      where: { status: CarStatus.AVAILABLE },
    }),

    carRepository.count({
      where: { status: CarStatus.RENTED },
    }),

    carRepository.count({
      where: { status: CarStatus.MAINTENANCE },
    }),

    rentalRepository.count({
      where: { status: RentalStatus.PENDING },
    }),

    rentalRepository.count({
      where: { status: RentalStatus.CONFIRMED },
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

    paymentRepository
      .createQueryBuilder("payment")
      .select("COALESCE(SUM(payment.amount), 0)", "total")
      .where("payment.payment_status = :status", {
        status: PaymentStatus.COMPLETED,
      })
      .getRawOne<{ total: string }>(),

    rentalRepository
      .createQueryBuilder("rental")
      .leftJoinAndSelect("rental.user", "user")
      .leftJoinAndSelect("rental.car", "car")
      .orderBy("rental.created_at", "DESC")
      .take(5)
      .getMany(),
  ]);

  return {
    users: {
      total: totalUsers,
      customers: totalCustomers,
      staff: totalStaff,
      admins: totalUsers - totalCustomers - totalStaff,
    },

    cars: {
      total: totalCars,
      available: availableCars,
      rented: rentedCars,
      maintenance: maintenanceCars,
    },

    rentals: {
      total: totalRentals,
      pending: pendingRentals,
      confirmed: confirmedRentals,
      active: activeRentals,
      completed: completedRentals,
      cancelled: cancelledRentals,
    },

    revenue: revenue?.total ?? "0.00",

    recentRentals,
  };
};

// GET ALL USERS
export const getAllUsers = async (
  page: number,
  limit: number,
  search?: string,
) => {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));

  const query = userRepository
    .createQueryBuilder("user")
    .leftJoinAndSelect("user.role", "role")
    .select([
      "user.user_id",
      "user.first_name",
      "user.last_name",
      "user.email",
      "user.phone",
      "user.created_at",
      "role.role_id",
      "role.role_name",
    ]);

  if (search) {
    query.andWhere(
      `(
        user.first_name ILIKE :search OR
        user.last_name ILIKE :search OR
        user.email ILIKE :search
      )`,
      { search: `%${search}%` },
    );
  }

  const [users, total] = await query
    .orderBy("user.created_at", "DESC")
    .skip((safePage - 1) * safeLimit)
    .take(safeLimit)
    .getManyAndCount();

  return {
    users,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

// GET ALL RENTALS
export const getAllRentals = async (
  page: number,
  limit: number,
  status?: RentalStatus,
) => {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));

  const query = rentalRepository
    .createQueryBuilder("rental")
    .leftJoinAndSelect("rental.user", "user")
    .leftJoinAndSelect("rental.car", "car")
    .leftJoinAndSelect("rental.payment", "payment");

  if (status) {
    query.andWhere("rental.status = :status", { status });
  }

  const [rentals, total] = await query
    .orderBy("rental.created_at", "DESC")
    .skip((safePage - 1) * safeLimit)
    .take(safeLimit)
    .getManyAndCount();

  return {
    rentals,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

// UPDATE USER ROLE
export const updateUserRole = async (userId: number, roleName: string) => {
  const user = await userRepository.findOne({
    where: { user_id: userId },
    relations: {
      role: true,
    },
  });

  if (!user) {
    throw createError("User not found", 404);
  }

  const role = await roleRepository.findOne({
    where: { role_name: roleName },
  });

  if (!role) {
    throw createError("Invalid role", 404);
  }

  user.role = role;

  await userRepository.save(user);

  return {
    user_id: user.user_id,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    role: role.role_name,
  };
};
