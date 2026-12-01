import type { Request, Response} from "express";
import { z } from "zod";
import * as carService from "./car.service.js";
import {
  createCarSchema,
  updateCarSchema,
  listCarsSchema,
} from "./car.schema.js";
import { AuthRequest } from "../../lib/middleware/auth.middleware.js";

const idSchema = z.coerce.number().int().positive();
const carId = (req: Request) => idSchema.parse(req.params.id);

// GET ALL CARS
export const getAllCars = async (req: AuthRequest, res: Response) => {
  const isStaff = ["Staff", "Admin"].includes(req.user!.role);
  const result = await carService.getAllCars(listCarsSchema.parse(req.query), isStaff);
  res.status(200).json({ success: true, ...result });
};

// GET CAR BY ID
export const getCarById = async (req: AuthRequest, res: Response) => {
  const isStaff = ["Staff", "Admin"].includes(req.user!.role);
  const car = await carService.getCarById(carId(req), isStaff );
  res.status(200).json({ success: true, car });
};

// CREATE CAR
export const createCar = async (req: Request, res: Response) => {
  const car = await carService.createCar(createCarSchema.parse(req.body));
  res
    .status(201)
    .json({ success: true, message: "Car created successfully", car });
};

export const updateCar = async (req: Request, res: Response) => {
  const car = await carService.updateCar(
    carId(req),
    updateCarSchema.parse(req.body),
  );
  res
    .status(200)
    .json({ success: true, message: "Car updated successfully", car });
};

export const deleteCar = async (req: Request, res: Response) => {
  const result = await carService.deleteCar(carId(req));
  res.status(200).json({ success: true, ...result });
};

export const restoreCar = async (req: Request, res: Response) => {
  const car = await carService.restoreCar(carId(req));
  res
    .status(200)
    .json({ success: true, message: "Car restored successfully", car });
};
