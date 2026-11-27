import { AppDataSource } from "../../lib/config/db.js";
import { Payment, PaymentMethod, PaymentStatus } from "../../lib/entities/Payments.js";
import { Rental, RentalStatus } from "../../lib/entities/Rental.js";

const paymentRepository = AppDataSource.getRepository(Payment);
const rentalRepository = AppDataSource.getRepository(Rental);

// Create payment
export const createPayment = async (
  user_id: number,
  data: {
    rental_id: number;
    payment_method: PaymentMethod;
  },
) => {
  const queryRunner = AppDataSource.createQueryRunner();

  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    const rental = await queryRunner.manager.findOne(Rental, {
      where: {
        rental_id: data.rental_id,
        user: { user_id },
      },
      relations: {
        user: true,
        car: true,
      },
      lock: {
        mode: "pessimistic_write",
      },
    });

    if (!rental) {
      throw new Error("Rental not found");
    }

    if (rental.status !== RentalStatus.PENDING) {
      throw new Error("Payment is only allowed for pending rentals");
    }

    const existingPayment = await queryRunner.manager.findOne(Payment, {
      where: {
        rental: { rental_id: data.rental_id },
      },
    });

    if (existingPayment) {
      throw new Error("Payment already exists for this rental");
    }

    const payment = queryRunner.manager.create(Payment, {
      rental,
      amount: rental.total_amount,
      payment_method: data.payment_method,
      payment_status: PaymentStatus.PENDING,
      paid_at: null,
    });

    const savedPayment = await queryRunner.manager.save(Payment, payment);

    await queryRunner.commitTransaction();

    return await paymentRepository.findOne({
      where: { payment_id: savedPayment.payment_id },
      relations: {
        rental: true,
      },
    });
  } catch (error) {
    await queryRunner.rollbackTransaction();
    throw error;
  } finally {
    await queryRunner.release();
  }
};

// Get payment by ID
export const getPaymentById = async (payment_id: number) => {
  return await paymentRepository.findOne({
    where: { payment_id },
    relations: {
      rental: {
        user: true,
        car: true,
      },
    },
  });
};

// Get payment by rental ID
export const getPaymentByRentalId = async (
  rental_id: number,
  user_id?: number,
) => {
  const query = paymentRepository
    .createQueryBuilder("payment")
    .leftJoinAndSelect("payment.rental", "rental")
    .leftJoinAndSelect("rental.car", "car")
    .leftJoinAndSelect("rental.user", "user")
    .where("rental.rental_id = :rental_id", { rental_id });

  if (user_id !== undefined) {
    query.andWhere("user.user_id = :user_id", { user_id });
  }

  return await query.getOne();
};

// Get logged-in customer's payments
export const getMyPayments = async (user_id: number) => {
  return await paymentRepository
    .createQueryBuilder("payment")
    .leftJoinAndSelect("payment.rental", "rental")
    .leftJoinAndSelect("rental.car", "car")
    .where("rental.user_id = :user_id", { user_id })
    .orderBy("payment.created_at", "DESC")
    .getMany();
};

// Get all payments (Admin / Staff)
export const getAllPayments = async () => {
  return await paymentRepository.find({
    relations: {
      rental: {
        user: true,
        car: true,
      },
    },
    order: {
      created_at: "DESC",
    },
  });
};

// Update payment status (Admin / Staff)
export const updatePaymentStatus = async (
  payment_id: number,
  payment_status: PaymentStatus,
) => {
  const queryRunner = AppDataSource.createQueryRunner();

  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    const payment = await queryRunner.manager.findOne(Payment, {
      where: { payment_id },
      relations: {
        rental: true,
      },
      lock: {
        mode: "pessimistic_write",
      },
    });

    if (!payment) {
      throw new Error("Payment not found");
    }

    if (payment.payment_status !== PaymentStatus.PENDING) {
      throw new Error("Only pending payments can be updated");
    }

    if (payment_status === PaymentStatus.PENDING) {
      throw new Error("Payment is already pending");
    }

    payment.payment_status = payment_status;
    payment.paid_at =
      payment_status === PaymentStatus.COMPLETED ? new Date() : null;

    await queryRunner.manager.save(Payment, payment);

    if (payment_status === PaymentStatus.COMPLETED) {
      payment.rental.status = RentalStatus.CONFIRMED;

      await queryRunner.manager.save(Rental, payment.rental);
    }

    await queryRunner.commitTransaction();

    return await paymentRepository.findOne({
      where: { payment_id },
      relations: {
        rental: true,
      },
    });
  } catch (error) {
    await queryRunner.rollbackTransaction();
    throw error;
  } finally {
    await queryRunner.release();
  }
};

// Customer dashboard payment statistics
export const getCustomerPaymentStats = async (user_id: number) => {
  const payments = await paymentRepository
    .createQueryBuilder("payment")
    .leftJoin("payment.rental", "rental")
    .where("rental.user_id = :user_id", { user_id })
    .select("COUNT(payment.payment_id)", "totalPayments")
    .addSelect(
      "COUNT(*) FILTER (WHERE payment.payment_status = :completed)",
      "completedPayments",
    )
    .addSelect(
      "COUNT(*) FILTER (WHERE payment.payment_status = :pending)",
      "pendingPayments",
    )
    .addSelect(
      "COUNT(*) FILTER (WHERE payment.payment_status = :failed)",
      "failedPayments",
    )
    .addSelect(
      "COALESCE(SUM(payment.amount) FILTER (WHERE payment.payment_status = :completed), 0)",
      "totalPaid",
    )
    .setParameters({
      completed: PaymentStatus.COMPLETED,
      pending: PaymentStatus.PENDING,
      failed: PaymentStatus.FAILED,
    })
    .getRawOne();

  return payments;
};

// Admin payment statistics
export const getAdminPaymentStats = async () => {
  const payments = await paymentRepository
    .createQueryBuilder("payment")
    .select("COUNT(payment.payment_id)", "totalPayments")
    .addSelect(
      "COUNT(*) FILTER (WHERE payment.payment_status = :completed)",
      "completedPayments",
    )
    .addSelect(
      "COUNT(*) FILTER (WHERE payment.payment_status = :pending)",
      "pendingPayments",
    )
    .addSelect(
      "COUNT(*) FILTER (WHERE payment.payment_status = :failed)",
      "failedPayments",
    )
    .addSelect(
      "COALESCE(SUM(payment.amount) FILTER (WHERE payment.payment_status = :completed), 0)",
      "totalRevenue",
    )
    .setParameters({
      completed: PaymentStatus.COMPLETED,
      pending: PaymentStatus.PENDING,
      failed: PaymentStatus.FAILED,
    })
    .getRawOne();

  return payments;
};
