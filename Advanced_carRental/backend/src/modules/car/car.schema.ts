import { z } from "zod";
import { CarStatus } from "../../lib/entities/Car.js";

const maxYear = new Date().getFullYear() + 1;

// numeric(10,2) kept as a validated string end to end
const money = z.coerce
  .string()
  .trim()
  .regex(/^\d{1,8}(\.\d{1,2})?$/, "Must be an amount with up to 2 decimals")
  .refine((v) => Number(v) > 0, "Must be greater than zero");

export const createCarSchema = z.object({
  brand: z.string().trim().min(1).max(100),
  model: z.string().trim().min(1).max(100),
  year: z.coerce.number().int().min(1886).max(maxYear),
  registration_number: z.string().trim().toUpperCase().min(4).max(30),
  daily_rate: money,
  image_url: z
    .url({ protocol: /^https?$/ })
    .max(500)
    .nullable()
    .optional(),

  specifications: z
    .record(z.string(), z.unknown())
    .refine((s) => JSON.stringify(s).length <= 5000, "Specifications too large")
    .optional(),
});

// Rented is no longer settable by hand: it is derived from rentals
export const updateCarSchema = createCarSchema
  .partial()
  .extend({
    status: z.enum([CarStatus.AVAILABLE, CarStatus.MAINTENANCE]).optional(),
    version: z.coerce.number().int().positive(),
  })
  .refine((d) => Object.keys(d).length > 0, "No valid update fields provided");

export const listCarsSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional(),
    status: z.enum(CarStatus).optional(),
    brand: z.string().trim().max(100).optional(),
    year_from: z.coerce.number().int().optional(),
    year_to: z.coerce.number().int().optional(),
    min_price: z.coerce.number().min(0).optional(),
    max_price: z.coerce.number().min(0).optional(),
    available_from: z.iso.date().optional(),
    available_to: z.iso.date().optional(),
    sort_by: z
      .enum(["created_at", "daily_rate", "year", "brand"])
      .default("created_at"),
    order: z.enum(["asc", "desc"]).default("desc"),
  })
  .refine((d) => !!d.available_from === !!d.available_to, {
    message: "available_from and available_to must be used together",
    path: ["available_from"],
  })
  .refine((d) => !d.available_from || d.available_to! >= d.available_from, {
    message: "available_to must be on or after available_from",
    path: ["available_to"],
  });

export type CreateCarInput = z.infer<typeof createCarSchema>;
export type UpdateCarInput = z.infer<typeof updateCarSchema>;
export type ListCarsQuery = z.infer<typeof listCarsSchema>;
