import { Router } from "express";

import * as paymentController from "../../modules/payment/payment.controller.js";
import { authenticate } from "../../lib/middleware/auth.middleware.js";
import { authorizeRoles } from "../../lib/middleware/role.middleware.js";

const router = Router();
router.use(authenticate);

// Customer
router.post("/", authorizeRoles("User"), paymentController.createPayment);

router.get(
  "/my-payments",
  authorizeRoles("User"),
  paymentController.getMyPayments,
);

router.get(
  "/rental/:rental_id",
  authorizeRoles("User"),
  paymentController.getPaymentByRentalId,
);

router.get(
  "/my-stats",
  authorizeRoles("User"),
  paymentController.getCustomerPaymentStats,
);

// Admin / Staff
router.get(
  "/",
  authorizeRoles("Admin", "Staff"),
  paymentController.getAllPayments,
);

router.get(
  "/:id",
  authorizeRoles("Admin", "Staff"),
  paymentController.getPaymentById,
);

router.patch(
  "/:id/status",
  authorizeRoles("Admin", "Staff"),
  paymentController.updatePaymentStatus,
);

// Admin
router.get(
  "/admin/stats",
  authorizeRoles("Admin"),
  paymentController.getAdminPaymentStats,
);

export default router;
