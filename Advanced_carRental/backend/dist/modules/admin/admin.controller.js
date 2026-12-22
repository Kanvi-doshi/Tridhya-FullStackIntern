import * as adminService from "../admin/admin.service.js";
import { RentalStatus } from "../../lib/entities/Rental.js";
import { dashboardQuerySchema } from "./admin.schema.js";
// DASHBOARD
export const getDashboard = async (req, res) => {
    const { months, top } = dashboardQuerySchema.parse(req.query);
    const stats = await adminService.getDashboardStats(months, top);
    res.status(200).json({
        success: true,
        message: "Admin dashboard data fetched successfully",
        stats,
    });
};
// GET ALL USERS
export const getAllUsers = async (req, res, next) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
        const search = typeof req.query.search === "string"
            ? req.query.search.trim()
            : undefined;
        const result = await adminService.getAllUsers(page, limit, search);
        res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        next(error);
    }
};
// GET ALL RENTALS
export const getAllRentals = async (req, res, next) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
        const status = req.query.status;
        if (status && !Object.values(RentalStatus).includes(status)) {
            res.status(400).json({
                success: false,
                message: "Invalid rental status",
            });
            return;
        }
        const result = await adminService.getAllRentals(page, limit, status);
        res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        next(error);
    }
};
// UPDATE USER ROLE
export const updateUserRole = async (req, res, next) => {
    try {
        const userId = Number(req.params.id);
        const { role_name } = req.body;
        if (!Number.isInteger(userId) || userId <= 0) {
            res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
            return;
        }
        const allowedRoles = ["User", "Staff", "Admin"];
        if (typeof role_name !== "string" || !allowedRoles.includes(role_name)) {
            res.status(400).json({
                success: false,
                message: "Invalid role name",
            });
            return;
        }
        if (req.user?.user_id === userId) {
            res.status(400).json({
                success: false,
                message: "You cannot change your own role",
            });
            return;
        }
        const user = await adminService.updateUserRole(userId, role_name);
        res.status(200).json({
            success: true,
            message: "User role updated successfully",
            user,
        });
    }
    catch (error) {
        next(error);
    }
};
