import type { Response } from "express";
import type { AuthRequest } from "../../lib/middleware/auth.middleware.js";

import * as paymentService from "../../modules/payment/payment.service.js";
import { PaymentMethod, PaymentStatus } from "../../lib/entities/Payments.js";

// Create payment
export const createPayment = async (req: AuthRequest, res: Response) => {
  try {
    const { rental_id, payment_method } = req.body;

    if (!rental_id || !payment_method) {
      return res.status(400).json({
        success: false,
        message: "Rental ID and payment method are required",
      });
    }

    if (!Number.isInteger(rental_id) || rental_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid rental ID",
      });
    }

    if (!Object.values(PaymentMethod).includes(payment_method)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    const payment = await paymentService.createPayment(req.user!.user_id, {
      rental_id,
      payment_method,
    });

    return res.status(201).json({
      success: true,
      message: "Payment created successfully",
      data: payment,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Payment creation failed";

    const statusCode = message === "Rental not found" ? 404 : 400;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Get my payments
export const getMyPayments = async (req: AuthRequest, res: Response) => {
  try {
    const payments = await paymentService.getMyPayments(req.user!.user_id);

    return res.status(200).json({
      success: true,
      data: payments,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payments",
    });
  }
};

// Get payment by ID (Admin / Staff)
export const getPaymentById = async (req: AuthRequest, res: Response) => {
  try {
    const payment_id = Number(req.params.id);

    if (!Number.isInteger(payment_id) || payment_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID",
      });
    }

    const payment = await paymentService.getPaymentById(payment_id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: payment,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment",
    });
  }
};

// Get payment by rental ID (Customer)
export const getPaymentByRentalId = async (req: AuthRequest, res: Response) => {
  try {
    const rental_id = Number(req.params.rental_id);

    if (!Number.isInteger(rental_id) || rental_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid rental ID",
      });
    }

    const payment = await paymentService.getPaymentByRentalId(
      rental_id,
      req.user!.user_id,
    );

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: payment,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment",
    });
  }
};

// Get all payments (Admin / Staff)
export const getAllPayments = async (req: AuthRequest, res: Response) => {
  try {
    const payments = await paymentService.getAllPayments();

    return res.status(200).json({
      success: true,
      data: payments,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payments",
    });
  }
};

// Update payment status (Admin / Staff)
export const updatePaymentStatus = async (req: AuthRequest, res: Response) => {
  try {
    const payment_id = Number(req.params.id);
    const { payment_status } = req.body;

    if (!Number.isInteger(payment_id) || payment_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID",
      });
    }

    if (!Object.values(PaymentStatus).includes(payment_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status",
      });
    }

    const payment = await paymentService.updatePaymentStatus(
      payment_id,
      payment_status,
    );

    return res.status(200).json({
      success: true,
      message: "Payment status updated successfully",
      data: payment,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Payment update failed";

    return res.status(message === "Payment not found" ? 404 : 400).json({
      success: false,
      message,
    });
  }
};

// Customer payment statistics
export const getCustomerPaymentStats = async (
  req: AuthRequest,
  res: Response,
) => {
  try {
    const stats = await paymentService.getCustomerPaymentStats(
      req.user!.user_id,
    );

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment statistics",
    });
  }
};

// Admin payment statistics
export const getAdminPaymentStats = async (req: AuthRequest, res: Response) => {
  try {
    const stats = await paymentService.getAdminPaymentStats();

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment statistics",
    });
  }
};
