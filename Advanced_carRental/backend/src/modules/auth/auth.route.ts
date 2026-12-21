import { Router } from "express";
import * as authController from "../../modules/auth/auth.controller.js";
import { authLimiter, resetLimiter } from "../../lib/middleware/rateLimiter.middleware.js";

const router = Router();

router.post("/register",authLimiter, authController.register);
router.post("/login",authLimiter, authController.login);
router.post("/refresh",authLimiter, authController.refresh);
router.post("/forgot-password", resetLimiter, authController.forgotPassword);
router.post("/reset-password", resetLimiter, authController.resetPassword);
router.post("/logout", authController.logout);

export default router;
