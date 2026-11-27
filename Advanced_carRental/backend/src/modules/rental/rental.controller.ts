import type { Response } from "express";
import type { AuthRequest } from "../../lib/middleware/auth.middleware.js";
import * as rentalService from "../../modules/rental/rental.services.js";
import { RentalStatus } from "../../lib/entities/Rental.js";

// Create rental
export const createRental = async (req: AuthRequest, res: Response) => {
  try {
    const { car_id, start_date, end_date } = req.body;

    if (!car_id || !start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: "Car ID, start date and end date are required",
      });
    }

    if (!Number.isInteger(car_id) || car_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid car ID",
      });
    }

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

    if (!dateRegex.test(start_date) || !dateRegex.test(end_date)) {
      return res.status(400).json({
        success: false,
        message: "Dates must be in YYYY-MM-DD format",
      });
    }

    const start = new Date(`${start_date}T00:00:00Z`);
    const end = new Date(`${end_date}T00:00:00Z`);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start.toISOString().slice(0, 10) !== start_date ||
      end.toISOString().slice(0, 10) !== end_date
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid rental dates",
      });
    }

    if (start_date > end_date) {
      return res.status(400).json({
        success: false,
        message: "End date must be after or equal to start date",
      });
    }

    const rental = await rentalService.createRental(req.user!.user_id, {
      car_id,
      start_date,
      end_date,
    });

    return res.status(201).json({
      success: true,
      message: "Rental created successfully",
      data: rental,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create rental";

    const statusCode =
      message === "User not found" || message === "Car not found" ? 404 : 400;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Get my rentals
export const getMyRentals = async (req: AuthRequest, res: Response) => {
  try {
    const rentals = await rentalService.getMyRentals(req.user!.user_id);

    return res.status(200).json({
      success: true,
      data: rentals,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch rentals",
    });
  }
};

// Get rental by ID
export const getRentalById = async (req: AuthRequest, res: Response) => {
  try {
    const rental_id = Number(req.params.id);

    if (!Number.isInteger(rental_id) || rental_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid rental ID",
      });
    }

    const rental = await rentalService.getRentalById(rental_id);

    if (!rental) {
      return res.status(404).json({
        success: false,
        message: "Rental not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: rental,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch rental",
    });
  }
};

// Get all rentals (Admin / Staff)
export const getAllRentals = async (req: AuthRequest, res: Response) => {
  try {
    const rentals = await rentalService.getAllRentals();

    return res.status(200).json({
      success: true,
      data: rentals,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch rentals",
    });
  }
};

// Get rental history
export const getRentalHistory = async (req: AuthRequest, res: Response) => {
  try {
    const rentals = await rentalService.getRentalHistory(req.user!.user_id);

    return res.status(200).json({
      success: true,
      data: rentals,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch rental history",
    });
  }
};

// Update rental status (Admin / Staff)
export const updateRentalStatus = async (req: AuthRequest, res: Response) => {
  try {
    const rental_id = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(rental_id) || rental_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid rental ID",
      });
    }

    if (!Object.values(RentalStatus).includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid rental status",
      });
    }

    const rental = await rentalService.updateRentalStatus(rental_id, status);

    return res.status(200).json({
      success: true,
      message: "Rental status updated successfully",
      data: rental,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update rental";

    return res.status(message === "Rental not found" ? 404 : 400).json({
      success: false,
      message,
    });
  }
};

// Cancel rental (Customer)
export const cancelRental = async (req: AuthRequest, res: Response) => {
  try {
    const rental_id = Number(req.params.id);

    if (!Number.isInteger(rental_id) || rental_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid rental ID",
      });
    }

    const rental = await rentalService.cancelRental(
      rental_id,
      req.user!.user_id,
    );

    return res.status(200).json({
      success: true,
      message: "Rental cancelled successfully",
      data: rental,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to cancel rental";

    return res.status(message === "Rental not found" ? 404 : 400).json({
      success: false,
      message,
    });
  }
};

// Customer dashboard statistics
export const getCustomerDashboardStats = async (
  req: AuthRequest,
  res: Response,
) => {
  try {
    const stats = await rentalService.getCustomerDashboardStats(
      req.user!.user_id,
    );

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics",
    });
  }
};

// Admin dashboard statistics
export const getAdminRentalStats = async (req: AuthRequest, res: Response) => {
  try {
    const stats = await rentalService.getAdminRentalStats();

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch rental statistics",
    });
  }
};
