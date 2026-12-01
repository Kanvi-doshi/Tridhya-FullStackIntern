import { Router } from "express";
import * as carController from "./car.controller.js";
import { authenticate } from "../../lib/middleware/auth.middleware.js";
import { authorizeRoles } from "../../lib/middleware/role.middleware.js";

const router = Router();

router.get("/", authenticate, carController.getAllCars);
router.get("/:id", authenticate, carController.getCarById);

// Staff and Admin
router.post(
  "/",
  authenticate,
  authorizeRoles("Staff", "Admin"),
  carController.createCar,
);

router.put(
  "/:id",
  authenticate,
  authorizeRoles("Staff", "Admin"),
  carController.updateCar,
);

// Admin only
router.delete(
  "/:id",
  authenticate,
  authorizeRoles("Admin"),
  carController.deleteCar,
);

router.patch(
  "/:id/restore",
  authenticate,
  authorizeRoles("Admin"),
  carController.restoreCar,
);

export default router;
