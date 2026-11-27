import type { Request, Response, NextFunction } from "express";
import * as carService from "./car.service.js";

// GET ALL CARS
export const getAllCars = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await carService.getAllCars({
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10,
      search: req.query.search as string,
      status: req.query.status as any,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// GET CAR BY ID
export const getCarById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const carId = Number(req.params.id);

    if (!Number.isInteger(carId) || carId <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid car ID",
      });
      return;
    }

    const car = await carService.getCarById(carId);

    res.status(200).json({
      success: true,
      car,
    });
  } catch (error) {
    next(error);
  }
};

// CREATE CAR
export const createCar = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      brand,
      model,
      year,
      registration_number,
      daily_rate,
      specifications,
    } = req.body;

    if (
      !brand ||
      !model ||
      !registration_number ||
      year === undefined ||
      daily_rate === undefined
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide all required car details",
      });
      return;
    }

    if (
      !Number.isInteger(Number(year)) ||
      Number(year) < 1886 ||
      Number(year) > new Date().getFullYear() + 1 ||
      !Number.isFinite(Number(daily_rate)) ||
      Number(daily_rate) <= 0
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid year or daily rate",
      });
      return;
    }

    const car = await carService.createCar({
      brand: String(brand).trim(),
      model: String(model).trim(),
      year: Number(year),
      registration_number: String(registration_number).trim(),
      daily_rate: Number(daily_rate),
      specifications,
    });

    res.status(201).json({
      success: true,
      message: "Car created successfully",
      car,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE CAR
export const updateCar = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const carId = Number(req.params.id);

    if (!Number.isInteger(carId) || carId <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid car ID",
      });
      return;
    }

    const allowedFields = [
      "brand",
      "model",
      "year",
      "registration_number",
      "daily_rate",
      "status",
      "specifications",
    ];

    const updateData: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid update fields provided",
      });
      return;
    }

    if (updateData.year !== undefined) {
      const year = Number(updateData.year);

      if (
        !Number.isInteger(year) ||
        year < 1886 ||
        year > new Date().getFullYear() + 1
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid car year",
        });
        return;
      }

      updateData.year = year;
    }

    if (updateData.daily_rate !== undefined) {
      const rate = Number(updateData.daily_rate);

      if (!Number.isFinite(rate) || rate <= 0) {
        res.status(400).json({
          success: false,
          message: "Daily rate must be greater than zero",
        });
        return;
      }

      updateData.daily_rate = rate;
    }

    const car = await carService.updateCar(carId, updateData);

    res.status(200).json({
      success: true,
      message: "Car updated successfully",
      car,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE CAR
export const deleteCar = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const carId = Number(req.params.id);

    if (!Number.isInteger(carId) || carId <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid car ID",
      });
      return;
    }

    const result = await carService.deleteCar(carId);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// RESTORE CAR
export const restoreCar = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const carId = Number(req.params.id);

    if (!Number.isInteger(carId) || carId <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid car ID",
      });
      return;
    }

    const car = await carService.restoreCar(carId);

    res.status(200).json({
      success: true,
      message: "Car restored successfully",
      car,
    });
  } catch (error) {
    next(error);
  }
};
