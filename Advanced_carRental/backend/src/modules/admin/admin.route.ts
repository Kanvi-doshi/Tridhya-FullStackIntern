import { Router } from "express";

import * as adminController from "../admin/admin.controller.js";

import { authenticate } from "../../lib/middleware/auth.middleware.js";
import { authorizeRoles } from "../../lib/middleware/role.middleware.js";

const router = Router();

// All admin routes require Admin access
router.use(authenticate, authorizeRoles("Admin"));

// Dashboard
router.get("/dashboard", adminController.getDashboard);

// User management
router.get("/users", adminController.getAllUsers);
router.patch("/users/:id/role", adminController.updateUserRole);

// Rental management
router.get("/rentals", adminController.getAllRentals);

export default router;
