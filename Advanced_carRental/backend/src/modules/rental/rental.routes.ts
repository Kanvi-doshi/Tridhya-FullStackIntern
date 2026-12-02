import { Router } from "express";
import * as rentalController from "../../modules/rental/rental.controller.js";
import { authenticate } from "../../lib/middleware/auth.middleware.js";
import { authorizeRoles } from "../../lib/middleware/role.middleware.js";
const router = Router();

router.use(authenticate);

// Customer
router.post("/", authorizeRoles("User"), rentalController.createRental);

router.get(
  "/my-rentals",
  authorizeRoles("User"),
  rentalController.getMyRentals,
);

router.get(
  "/history",
  authorizeRoles("User"),
  rentalController.getRentalHistory,
);

router.get(
  "/my-stats",
  authorizeRoles("User"),
  rentalController.getCustomerDashboardStats,
);

router.patch(
  "/:id/cancel",
  authorizeRoles("User"),
  rentalController.cancelRental,
);

// Admin / Staff
router.get(
  "/",
  authorizeRoles("Admin", "Staff"),
  rentalController.getAllRentals,
);

router.get(
  "/:id",
  authorizeRoles("User", "Admin", "Staff"),
  rentalController.getRentalById,
);

router.patch(
  "/:id/status",
  authorizeRoles("Admin", "Staff"),
  rentalController.updateRentalStatus,
);

// Admin
router.get(
  "/admin/stats",
  authorizeRoles("Admin"),
  rentalController.getAdminRentalStats,
);

export default router;
