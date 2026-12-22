import { z } from "zod";
const email = z.string().trim().toLowerCase().email().max(150);
export const registerSchema = z.object({
    first_name: z.string().trim().min(1).max(100),
    last_name: z.string().trim().min(1).max(100),
    email,
    password: z
        .string()
        .min(8)
        .max(72)
        .regex(/[A-Za-z]/, "Must contain a letter")
        .regex(/\d/, "Must contain a number"),
    phone: z
        .string()
        .trim()
        .regex(/^\+?[0-9]{10,15}$/, "Invalid phone number"),
});
export const loginSchema = z.object({
    email,
    password: z.string().min(1).max(72),
});
export const changePasswordSchema = z
    .object({
    currentPassword: z.string().min(1).max(72),
    newPassword: registerSchema.shape.password,
    confirmPassword: z.string(),
})
    .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
});
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z
    .object({
    token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid token"),
    newPassword: registerSchema.shape.password,
    confirmPassword: z.string(),
})
    .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
});
