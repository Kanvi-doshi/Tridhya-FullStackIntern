import { Router } from "express";

import * as userController from "../user/user.controller.js";
import { authenticate } from "../../lib/middleware/auth.middleware.js";
import { authorizeRoles } from "../../lib/middleware/role.middleware.js";

const router = Router();

router.use(authenticate);

router.get("/me", userController.getMyProfile);
router.put("/me", userController.updateMyProfile);
router.get("/", authorizeRoles("Admin", "Staff"), userController.getAllUsers);
router.patch("/me/password", userController.changePassword);
router.get(
  "/:id",
  authorizeRoles("Admin", "Staff"),
  userController.getUserById,
);
router.patch(
  "/:id/role",
  authorizeRoles("Admin"),
  userController.updateUserRole,
);

router.delete("/:id", authorizeRoles("Admin"), userController.deleteUser);

export default router;
