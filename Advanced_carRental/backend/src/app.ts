import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import cors from "cors";
import { globalLimiter } from "./lib/middleware/rateLimiter.middleware.js";

import authRoutes from "./modules/auth/auth.route.js";
import carRoutes from "./modules/car/car.route.js";
import adminRoutes from "./modules/admin/admin.route.js";
import userRoutes from "./modules/user/user.route.js";
import rentalRoutes from "./modules/rental/rental.routes.js";
import paymentRoutes from "./modules/payment/payment.route.js";
import { notFound, errorHandler } from "./lib/middleware/error.middleware.js";


const app = express();
app.use(
  helmet({
    contentSecurityPolicy: true,
    crossOriginEmbedderPolicy: false,
    referrerPolicy: {
      policy: "strict-origin-when-cross-origin",
    },
  }),
);

const allowedOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 204,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "100kb" }));
app.use(globalLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/cars", carRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/rentals", rentalRoutes);
app.use("/api/payments", paymentRoutes);


app.use(notFound);
app.use(errorHandler); 

export default app;
