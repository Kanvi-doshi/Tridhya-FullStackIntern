import { AppDataSource } from "../../lib/config/db.js";
import { User } from "../../lib/entities/User.js";
import { Role } from "../../lib/entities/Role.js";
import bcrypt from "bcrypt";
import { revokeAllUserTokens } from "../auth/auth.services.js";
const userRepository = AppDataSource.getRepository(User);
const roleRepository = AppDataSource.getRepository(Role);
// Get all users
export const getAllUsers = async () => {
    return await userRepository.find({
        relations: { role: true },
        select: {
            user_id: true,
            first_name: true,
            last_name: true,
            email: true,
            phone: true,
            role_id: true,
            created_at: true,
            updated_at: true,
            role: {
                role_id: true,
                role_name: true,
            },
        },
        order: { created_at: "DESC" },
    });
};
// Get user by ID
export const getUserById = async (user_id) => {
    return await userRepository.findOne({
        where: { user_id },
        relations: { role: true },
        select: {
            user_id: true,
            first_name: true,
            last_name: true,
            email: true,
            phone: true,
            role_id: true,
            created_at: true,
            updated_at: true,
            role: {
                role_id: true,
                role_name: true,
            },
        },
    });
};
// Get logged-in user's profile
export const getMyProfile = async (user_id) => {
    const user = await userRepository.findOne({
        where: { user_id },
        relations: { role: true },
        select: {
            user_id: true,
            first_name: true,
            last_name: true,
            email: true,
            phone: true,
            role_id: true,
            created_at: true,
            updated_at: true,
            role: {
                role_id: true,
                role_name: true,
            },
        },
    });
    if (!user) {
        throw new Error("User not found");
    }
    return user;
};
// Update logged-in user's profile
export const updateMyProfile = async (user_id, data) => {
    const user = await userRepository.findOne({
        where: { user_id },
    });
    if (!user) {
        throw new Error("User not found");
    }
    if (data.first_name !== undefined) {
        user.first_name = data.first_name;
    }
    if (data.last_name !== undefined) {
        user.last_name = data.last_name;
    }
    if (data.phone !== undefined) {
        user.phone = data.phone;
    }
    await userRepository.save(user);
    return await getMyProfile(user_id);
};
// Change password
export const changePassword = async (user_id, currentPassword, newPassword) => {
    const user = await userRepository.findOne({
        where: { user_id },
        select: {
            user_id: true,
            password: true,
        },
    });
    if (!user) {
        throw new Error("User not found");
    }
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
        throw new Error("Current password is incorrect");
    }
    user.password = await bcrypt.hash(newPassword, 12);
    await userRepository.save(user);
    await revokeAllUserTokens(user_id);
    return { message: "Password changed successfully" };
};
// Update user role
export const updateUserRole = async (user_id, role_id) => {
    const user = await userRepository.findOne({
        where: { user_id },
    });
    if (!user) {
        throw new Error("User not found");
    }
    const role = await roleRepository.findOne({
        where: { role_id },
    });
    if (!role) {
        throw new Error("Role not found");
    }
    user.role_id = role_id;
    await userRepository.save(user);
    return await getUserById(user_id);
};
// Soft delete user
export const deleteUser = async (user_id) => {
    const user = await userRepository.findOne({
        where: { user_id },
    });
    if (!user) {
        throw new Error("User not found");
    }
    await AppDataSource.transaction((em) => em.softDelete(User, user_id));
    await revokeAllUserTokens(user_id);
    return { message: "User deleted successfully" };
};
