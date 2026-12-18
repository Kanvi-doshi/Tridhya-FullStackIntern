import { z } from "zod";
import { RentalStatus } from "../../lib/entities/Rental.js";
import { PaymentMethod } from "../../lib/entities/Payments.js";

export const createRentalSchema = z
  .object({
    car_id: z.coerce.number().int().positive(),
    start_date: z.iso.date(), // real calendar dates only, YYYY-MM-DD
    end_date: z.iso.date(),
    payment_method: z.enum(PaymentMethod),
  })
  .refine((d) => d.end_date >= d.start_date, {
    message: "End date must be on or after start date",
    path: ["end_date"],
  })
  // "Today" in the business time zone; change the zone if you operate elsewhere
  .refine(
    (d) =>
      d.start_date >=
      new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
    {
      message: "Start date cannot be in the past",
      path: ["start_date"],
    },
  );

export const listRentalsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(RentalStatus).optional(),
  car_id: z.coerce.number().int().positive().optional(),
  user_id: z.coerce.number().int().positive().optional(), // only honoured for Staff/Admin
});

export const updateStatusSchema = z.object({ status: z.enum(RentalStatus) });

export type CreateRentalInput = z.infer<typeof createRentalSchema>;
export type ListRentalsQuery = z.infer<typeof listRentalsSchema>;
