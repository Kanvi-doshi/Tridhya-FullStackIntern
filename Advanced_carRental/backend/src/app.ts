import express from "express";

import cookieParser from "cookie-parser";
import authRoutes from "./modules/auth/auth.route.js";
import carRoutes from "./modules/car/car.route.js";
import adminRoutes from "./modules/admin/admin.route.js";
import userRoutes from "./modules/user/user.route.js";
import rentalRoutes from "./modules/rental/rental.routes.js";
import paymentRoutes from "./modules/payment/payment.route.js";

const app = express();
app.use(cookieParser());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/cars", carRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/rentals", rentalRoutes);
app.use("/api/payments", paymentRoutes);


export default app;
