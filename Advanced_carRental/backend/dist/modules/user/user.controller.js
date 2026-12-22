import * as userService from "../../modules/user/user.service.js";
import { changePasswordSchema } from "../../modules/auth/auth.schema.js";
// Get all users
export const getAllUsers = async (req, res) => {
    try {
        const users = await userService.getAllUsers();
        return res.status(200).json({
            success: true,
            data: users,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch users",
        });
    }
};
// Get user by ID
export const getUserById = async (req, res) => {
    try {
        const user_id = Number(req.params.id);
        if (!Number.isInteger(user_id) || user_id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const user = await userService.getUserById(user_id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }
        return res.status(200).json({
            success: true,
            data: user,
        });
    }
    catch {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch user",
        });
    }
};
// Get my profile
export const getMyProfile = async (req, res) => {
    try {
        const user = await userService.getMyProfile(req.user.user_id);
        return res.status(200).json({
            success: true,
            data: user,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch profile";
        return res.status(message === "User not found" ? 404 : 500).json({
            success: false,
            message,
        });
    }
};
// Update my profile
export const updateMyProfile = async (req, res) => {
    try {
        const { first_name, last_name, phone } = req.body;
        if (first_name === undefined &&
            last_name === undefined &&
            phone === undefined) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one field to update",
            });
        }
        if (first_name !== undefined &&
            (typeof first_name !== "string" || !first_name.trim())) {
            return res.status(400).json({
                success: false,
                message: "Invalid first name",
            });
        }
        if (last_name !== undefined &&
            (typeof last_name !== "string" || !last_name.trim())) {
            return res.status(400).json({
                success: false,
                message: "Invalid last name",
            });
        }
        if (phone !== undefined && (typeof phone !== "string" || !phone.trim())) {
            return res.status(400).json({
                success: false,
                message: "Invalid phone number",
            });
        }
        const user = await userService.updateMyProfile(req.user.user_id, {
            first_name: first_name?.trim(),
            last_name: last_name?.trim(),
            phone: phone?.trim(),
        });
        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: user,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Profile update failed";
        return res.status(message === "User not found" ? 404 : 500).json({
            success: false,
            message,
        });
    }
};
// Change password
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = changePasswordSchema.parse(req.body);
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "All password fields are required",
            });
        }
        if (typeof newPassword !== "string" || newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters",
            });
        }
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match",
            });
        }
        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "New password must differ from current password",
            });
        }
        const result = await userService.changePassword(req.user.user_id, currentPassword, newPassword);
        return res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Password change failed";
        return res.status(400).json({
            success: false,
            message,
        });
    }
};
// Update user role
export const updateUserRole = async (req, res) => {
    try {
        const user_id = Number(req.params.id);
        const { role_id } = req.body;
        if (!Number.isInteger(user_id) || user_id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        if (!Number.isInteger(role_id) || role_id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid role ID",
            });
        }
        if (user_id === req.user.user_id) {
            return res.status(400).json({
                success: false,
                message: "You cannot change your own role",
            });
        }
        const user = await userService.updateUserRole(user_id, role_id);
        return res.status(200).json({
            success: true,
            message: "User role updated successfully",
            data: user,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update role";
        return res.status(400).json({
            success: false,
            message,
        });
    }
};
// Delete user
export const deleteUser = async (req, res) => {
    try {
        const user_id = Number(req.params.id);
        if (!Number.isInteger(user_id) || user_id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        if (user_id === req.user.user_id) {
            return res.status(400).json({
                success: false,
                message: "You cannot delete your own account",
            });
        }
        const result = await userService.deleteUser(user_id);
        return res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete user";
        return res.status(message === "User not found" ? 404 : 500).json({
            success: false,
            message,
        });
    }
};
