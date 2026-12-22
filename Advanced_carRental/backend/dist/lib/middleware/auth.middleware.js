import jwt from "jsonwebtoken";
import { AppDataSource } from "../../lib/config/db.js";
import { User } from "../../lib/entities/User.js";
import { auditContext } from "../audit/audit-context.js";
const userRepository = AppDataSource.getRepository(User);
export const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            res.status(401).json({
                success: false,
                message: "Access token is required",
            });
            return;
        }
        const token = authHeader.split(" ")[1];
        if (!token) {
            res.status(401).json({
                success: false,
                message: "Invalid authorization header",
            });
            return;
        }
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error("JWT_SECRET is not configured");
        }
        const decoded = jwt.verify(token, secret);
        if (typeof decoded === "string" ||
            !Number.isInteger(decoded.user_id) ||
            decoded.user_id <= 0 ||
            decoded.tokenType !== "access") {
            res.status(401).json({
                success: false,
                message: "Invalid access token",
            });
            return;
        }
        const payload = decoded;
        // Fetch the latest user and role from PostgreSQL
        const user = await userRepository.findOne({
            where: {
                user_id: payload.user_id,
            },
            relations: {
                role: true,
            },
            select: {
                user_id: true,
                email: true,
                role_id: true,
                role: {
                    role_id: true,
                    role_name: true,
                },
            },
        });
        if (!user) {
            res.status(401).json({
                success: false,
                message: "User not found or account deactivated",
            });
            return;
        }
        req.user = {
            user_id: user.user_id,
            email: user.email,
            role_id: user.role_id,
            role: user.role.role_name,
        };
        auditContext.run({ user_id: user.user_id }, next);
    }
    catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            res.status(401).json({
                success: false,
                message: "Token has expired",
            });
            return;
        }
        if (error instanceof jwt.JsonWebTokenError) {
            res.status(401).json({
                success: false,
                message: "Invalid token",
            });
            return;
        }
        next(error);
    }
};
