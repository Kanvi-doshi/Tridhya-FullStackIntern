import { Router } from "express";
import * as rentalController from "../../modules/rental/rental.controller.js";
import { authenticate } from "../../lib/middleware/auth.middleware.js";
import { authorizeRoles } from "../../lib/middleware/role.middleware.js";
const router = Router();

router.use(authenticate);

// Customer
router.post("/", authorizeRoles("Customer"), rentalController.createRental);

router.get(
  "/my-rentals",
  authorizeRoles("Customer"),
  rentalController.getMyRentals,
);

router.get(
  "/history",
  authorizeRoles("Customer"),
  rentalController.getRentalHistory,
);

router.get(
  "/my-stats",
  authorizeRoles("Customer"),
  rentalController.getCustomerDashboardStats,
);

router.patch(
  "/:id/cancel",
  authorizeRoles("Customer"),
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
  authorizeRoles("Admin", "Staff"),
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
