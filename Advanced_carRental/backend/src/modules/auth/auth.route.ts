import { Router } from "express";
import * as authController from "../../modules/auth/auth.controller.js";
import rateLimit from "express-rate-limit";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts, try again later" },
});

const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, try again later" },
});
  ``
router.post("/register",authLimiter, authController.register);
router.post("/login",authLimiter, authController.login);
router.post("/refresh",authLimiter, authController.refresh);
router.post("/forgot-password", resetLimiter, authController.forgotPassword);
router.post("/reset-password", resetLimiter, authController.resetPassword);
router.post("/logout", authController.logout);

export default router;
