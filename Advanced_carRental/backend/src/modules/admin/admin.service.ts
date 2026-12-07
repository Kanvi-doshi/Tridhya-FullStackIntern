import { AppDataSource } from "../../lib/config/db.js";
import { User } from "../../lib/entities/User.js";
import { Role } from "../../lib/entities/Role.js";
import { Rental, RentalStatus } from "../../lib/entities/Rental.js";
import { getRentalStats, getRentals } from "../rental/rental.services.js";
import { getPaymentStats } from "../payment/payment.service.js";

const userRepository = AppDataSource.getRepository(User);
const roleRepository = AppDataSource.getRepository(Role);
const rentalRepository = AppDataSource.getRepository(Rental);

const createError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

// ADMIN DASHBOARD STATISTICS
export const getDashboardStats = async (months: number, top: number) => {
  const [
    roleRows,
    [cars],
    rentals,
    payments,
    monthlyRevenue,
    mostRentedCars,

    recent,
  ] = await Promise.all([
    // users per role
    AppDataSource.query<{ role: string; count: number }[]>(`
      SELECT r.role_name AS role, COUNT(*)::int AS count
      FROM users u JOIN roles r ON r.role_id = u.role_id
      WHERE u.deleted_at IS NULL
      GROUP BY r.role_name`),

    // every car lands in exactly one state, so the numbers add up to the total
    AppDataSource.query<
      {
        total: number;
        rented: number;
        maintenance: number;
        reserved: number;
        available: number;
      }[]
    >(`
      SELECT COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE state = 'rented')::int AS rented,
             COUNT(*) FILTER (WHERE state = 'maintenance')::int AS maintenance,
             COUNT(*) FILTER (WHERE state = 'reserved')::int AS reserved,
             COUNT(*) FILTER (WHERE state = 'available')::int AS available
      FROM (
        SELECT CASE
          WHEN EXISTS (SELECT 1 FROM rentals r WHERE r.car_id = c.car_id AND r.status = 'Active') THEN 'rented'
          WHEN c.status = 'Maintenance' THEN 'maintenance'
          WHEN EXISTS (SELECT 1 FROM rentals r WHERE r.car_id = c.car_id
                       AND r.status IN ('Pending', 'Confirmed')
                       AND CURRENT_DATE BETWEEN r.start_date AND r.end_date) THEN 'reserved'
          ELSE 'available'
        END AS state
        FROM cars c WHERE c.deleted_at IS NULL
      ) t`),

    getRentalStats(), // rentals per status (one GROUP BY)
    getPaymentStats(), // payments per status + totals (one GROUP BY)

    // revenue per month, with months that had no payments shown as 0
    AppDataSource.query<
      { month: string; revenue: string; refunded: string; payments: number }[]
    >(
      `
      SELECT to_char(m.month, 'YYYY-MM') AS month,
             ROUND(COALESCE(SUM(p.amount) FILTER (WHERE p.payment_status = 'Completed'), 0), 2)::text AS revenue,
             ROUND(COALESCE(SUM(p.amount) FILTER (WHERE p.payment_status = 'Refunded'), 0), 2)::text AS refunded,
             COUNT(p.payment_id) FILTER (WHERE p.payment_status = 'Completed')::int AS payments
      FROM generate_series(
             date_trunc('month', now()) - make_interval(months => $1 - 1),
             date_trunc('month', now()),
             interval '1 month') AS m(month)
      LEFT JOIN payments p ON p.paid_at >= m.month AND p.paid_at < m.month + interval '1 month'
      GROUP BY m.month
      ORDER BY m.month`,
      [months],
    ),

    // most rented cars (cancelled bookings don't count)
    AppDataSource.query<
      {
        car_id: number;
        brand: string;
        model: string;
        registration_number: string;
        rentals: number;
        completed_value: string;
      }[]
    >(
      `
      SELECT c.car_id, c.brand, c.model, c.registration_number, c.image_url,
             COUNT(r.rental_id)::int AS rentals,
             ROUND(COALESCE(SUM(r.total_amount) FILTER (WHERE r.status = 'Completed'), 0), 2)::text AS completed_value
      FROM rentals r JOIN cars c ON c.car_id = r.car_id
      WHERE r.status <> 'Cancelled' AND c.deleted_at IS NULL
      GROUP BY c.car_id
      ORDER BY rentals DESC, c.car_id
      LIMIT $1`,
      [top],
    ),

    getRentals({ page: 1, limit: 5 }), // latest bookings, with safe user columns
  ]);

  const role = Object.fromEntries(roleRows.map((r) => [r.role, r.count]));

  return {
    users: {
      total: roleRows.reduce((sum, r) => sum + r.count, 0),
      customers: role.User ?? 0,
      staff: role.Staff ?? 0,
      admins: role.Admin ?? 0,
    },
    cars,
    rentals: {
      total: rentals.totalRentals,
      pending: rentals.pendingRentals,
      confirmed: rentals.confirmedRentals,
      active: rentals.activeRentals,
      completed: rentals.completedRentals,
      cancelled: rentals.cancelledRentals,
    },
    revenue: payments.totalPaid, // completed payments (refunds already excluded)
    payments,
    monthlyRevenue,
    mostRentedCars,
    recentRentals: recent.rentals,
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
