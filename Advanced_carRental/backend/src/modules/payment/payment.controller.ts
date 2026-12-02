import type { Response } from "express";
import { z } from "zod";
import type { AuthRequest } from "../../lib/middleware/auth.middleware.js";
import { PaymentStatus } from "../../lib/entities/Payments.js";
import * as paymentService from "./payment.service.js";
import {
  createPaymentSchema,
  listPaymentsSchema,
  updatePaymentStatusSchema,
} from "./payment.schema.js";

const idSchema = z.coerce.number().int().positive();

// Customer: pay for a rental
export const createPayment = async (req: AuthRequest, res: Response) => {
  const payment = await paymentService.createPayment(
    req.user!.user_id,
    createPaymentSchema.parse(req.body),
  );
  res
    .status(201)
    .json({
      success: true,
      message: "Payment created successfully",
      data: payment,
    });
};

// Customer: my payments
export const getMyPayments = async (req: AuthRequest, res: Response) => {
  const { payments, pagination } = await paymentService.getPayments(
    listPaymentsSchema.parse(req.query),
    req.user!.user_id,
  );
  res.status(200).json({ success: true, data: payments, pagination });
};

// Staff/Admin: all payments
export const getAllPayments = async (req: AuthRequest, res: Response) => {
  const { payments, pagination } = await paymentService.getPayments(
    listPaymentsSchema.parse(req.query),
  );
  res.status(200).json({ success: true, data: payments, pagination });
};

// Staff/Admin: one payment
export const getPaymentById = async (req: AuthRequest, res: Response) => {
  const payment = await paymentService.getPayment({
    payment_id: idSchema.parse(req.params.id),
  });
  res.status(200).json({ success: true, data: payment });
};

// Customer: payment of one of their own rentals
export const getPaymentByRentalId = async (req: AuthRequest, res: Response) => {
  const payment = await paymentService.getPayment(
    { rental_id: idSchema.parse(req.params.rental_id) },
    req.user!.user_id,
  );
  res.status(200).json({ success: true, data: payment });
};

// Staff/Admin: verify, fail or (Admin only) refund
export const updatePaymentStatus = async (req: AuthRequest, res: Response) => {
  const { payment_status } = updatePaymentStatusSchema.parse(req.body);

  if (payment_status === PaymentStatus.REFUNDED && req.user!.role !== "Admin") {
    res
      .status(403)
      .json({ success: false, message: "Only an Admin can refund a payment" });
    return;
  }

  const payment = await paymentService.updatePaymentStatus(
    idSchema.parse(req.params.id),
    payment_status,
  );
  res
    .status(200)
    .json({
      success: true,
      message: "Payment status updated successfully",
      data: payment,
    });
};

// Customer dashboard
export const getCustomerPaymentStats = async (
  req: AuthRequest,
  res: Response,
) => {
  res
    .status(200)
    .json({
      success: true,
      data: await paymentService.getPaymentStats(req.user!.user_id),
    });
};

// Admin dashboard
export const getAdminPaymentStats = async (
  _req: AuthRequest,
  res: Response,
) => {
  res
    .status(200)
    .json({ success: true, data: await paymentService.getPaymentStats() });
};
