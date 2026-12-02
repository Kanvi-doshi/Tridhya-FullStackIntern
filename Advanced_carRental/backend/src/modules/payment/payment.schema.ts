import { z } from "zod";
import { PaymentMethod, PaymentStatus } from "../../lib/entities/Payments.js";

export const createPaymentSchema = z.object({
  rental_id: z.coerce.number().int().positive(),
  payment_method: z.enum(PaymentMethod),
});

// Pending is only ever the starting state, so it can't be a target
export const updatePaymentStatusSchema = z.object({
  payment_status: z.enum([
    PaymentStatus.COMPLETED,
    PaymentStatus.FAILED,
    PaymentStatus.REFUNDED,
  ]),
});

export const listPaymentsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  payment_status: z.enum(PaymentStatus).optional(),
  payment_method: z.enum(PaymentMethod).optional(),
  rental_id: z.coerce.number().int().positive().optional(),
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type ListPaymentsQuery = z.infer<typeof listPaymentsSchema>;
