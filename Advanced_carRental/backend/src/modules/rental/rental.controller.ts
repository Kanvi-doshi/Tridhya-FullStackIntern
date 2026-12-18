import type { Response } from "express";
import { z } from "zod";
import type { AuthRequest } from "../../lib/middleware/auth.middleware.js";
import { RentalStatus } from "../../lib/entities/Rental.js";
import * as rentalService from "./rental.services.js";
import {
  createRentalSchema,
  listRentalsSchema,
  updateStatusSchema,
} from "./rental.schema.js";

const idSchema = z.coerce.number().int().positive();
const rentalId = (req: AuthRequest) => idSchema.parse(req.params.id);

// Customer: create a booking
export const createRental = async (req: AuthRequest, res: Response) => {
  const {rental,payment} = await rentalService.createRental(
    req.user!.user_id,
    createRentalSchema.parse(req.body),
  );
  res
    .status(201)
    .json({
      success: true,
      message: "Rental created successfully",
      data: rental,
      payment
    });
};

// Customer: my rentals
export const getMyRentals = async (req: AuthRequest, res: Response) => {
  const { rentals, pagination } = await rentalService.getRentals(
    listRentalsSchema.parse(req.query),
    req.user!.user_id,
  );
  res.status(200).json({ success: true, data: rentals, pagination });
};

// Customer: completed rentals only
export const getRentalHistory = async (req: AuthRequest, res: Response) => {
  const { rentals, pagination } = await rentalService.getRentals(
    { ...listRentalsSchema.parse(req.query), status: RentalStatus.COMPLETED },
    req.user!.user_id,
  );
  res.status(200).json({ success: true, data: rentals, pagination });
};

// Staff/Admin: all rentals
export const getAllRentals = async (req: AuthRequest, res: Response) => {
  const { rentals, pagination } = await rentalService.getRentals(
    listRentalsSchema.parse(req.query),
  );
  res.status(200).json({ success: true, data: rentals, pagination });
};

// Everyone: one rental (customers only see their own)
export const getRentalById = async (req: AuthRequest, res: Response) => {
  const isStaff = ["Staff", "Admin"].includes(req.user!.role);
  const rental = await rentalService.getRentalById(
    rentalId(req),
    isStaff ? undefined : req.user!.user_id,
  );
  res.status(200).json({ success: true, data: rental });
};

// Staff/Admin: confirm, reject, pick up, return
export const updateRentalStatus = async (req: AuthRequest, res: Response) => {
  const { status } = updateStatusSchema.parse(req.body);
  const rental = await rentalService.updateRentalStatus(rentalId(req), status);
  res
    .status(200)
    .json({
      success: true,
      message: "Rental status updated successfully",
      data: rental,
    });
};

// Customer: cancel own rental
export const cancelRental = async (req: AuthRequest, res: Response) => {
  const rental = await rentalService.updateRentalStatus(
    rentalId(req),
    RentalStatus.CANCELLED,
    req.user!.user_id,
  );
  res
    .status(200)
    .json({
      success: true,
      message: "Rental cancelled successfully",
      data: rental,
    });
};

// Customer dashboard
export const getCustomerDashboardStats = async (
  req: AuthRequest,
  res: Response,
) => {
  res
    .status(200)
    .json({
      success: true,
      data: await rentalService.getRentalStats(req.user!.user_id),
    });
};

// Admin dashboard
export const getAdminRentalStats = async (_req: AuthRequest, res: Response) => {
  res
    .status(200)
    .json({ success: true, data: await rentalService.getRentalStats() });
};
