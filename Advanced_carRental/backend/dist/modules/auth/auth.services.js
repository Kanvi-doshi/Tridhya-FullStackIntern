import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { IsNull } from "typeorm";
import { sendPasswordResetEmail } from "../../lib/events/mailer.js";
import { AppDataSource } from "../../lib/config/db.js";
import { User } from "../../lib/entities/User.js";
import { Role } from "../../lib/entities/Role.js";
import { RefreshToken } from "../../lib/entities/RefreshToken.js";
const userRepository = AppDataSource.getRepository(User);
const roleRepository = AppDataSource.getRepository(Role);
const refreshRepository = AppDataSource.getRepository(RefreshToken);
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
export const requestPasswordReset = async (email) => {
    const user = await userRepository.findOne({ where: { email } });
    if (!user)
        return;
    const rawToken = crypto.randomBytes(32).toString("hex");
    // Overwrites any earlier pending token, so only the newest link works
    await userRepository.update(user.user_id, {
        reset_token_hash: hashRefreshToken(rawToken),
        reset_token_expires_at: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    });
    const baseUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";
    await sendPasswordResetEmail(user.email, `${baseUrl}/reset-password?token=${rawToken}`);
};
export const resetPassword = async (rawToken, newPassword) => {
    const tokenHash = hashRefreshToken(rawToken);
    const newHash = await bcrypt.hash(newPassword, 12);
    await AppDataSource.transaction(async (em) => {
        // Atomic single use: the row only matches while the token is set and unexpired,and the same statement clears it, so two simultaneous requests can't both win
        const result = await em
            .createQueryBuilder()
            .update(User)
            .set({
            password: newHash,
            reset_token_hash: null,
            reset_token_expires_at: null,
        })
            .where("reset_token_hash = :tokenHash", { tokenHash })
            .andWhere("reset_token_expires_at > now()")
            .andWhere("deleted_at IS NULL")
            .returning(["user_id"])
            .execute();
        if (!result.raw?.length) {
            throw createError("Invalid or expired reset token", 400);
        }
        const user_id = result.raw[0].user_id;
        // Sign the user out everywhere
        await em
            .createQueryBuilder()
            .update(RefreshToken)
            .set({ revoked_at: new Date() })
            .where("user_id = :user_id AND revoked_at IS NULL", { user_id })
            .execute();
    });
};
const createError = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const getSecrets = () => {
    const accessSecret = process.env.JWT_SECRET;
    const refreshSecret = process.env.JWT_REFRESH_SECRET;
    if (!accessSecret || !refreshSecret) {
        throw new Error("JWT secrets are not configured");
    }
    return { accessSecret, refreshSecret };
};
// CREATE ACCESS TOKEN
const generateAccessToken = (user) => {
    const { accessSecret } = getSecrets();
    return jwt.sign({
        user_id: user.user_id,
        role: user.role.role_name,
        tokenType: "access",
    }, accessSecret, { expiresIn: "10m" });
};
// HASH REFRESH TOKEN
const hashRefreshToken = (token) => {
    return crypto.createHash("sha256").update(token).digest("hex");
};
// GENERATE AND STORE REFRESH TOKEN
const generateRefreshToken = async (user) => {
    const { refreshSecret } = getSecrets();
    const refreshToken = jwt.sign({
        user_id: user.user_id,
        tokenType: "refresh",
        tokenId: crypto.randomUUID(),
    }, refreshSecret, { expiresIn: "7d" });
    const tokenHash = hashRefreshToken(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const tokenRecord = refreshRepository.create({
        user,
        token_hash: tokenHash,
        expires_at: expiresAt,
        revoked_at: null,
    });
    await refreshRepository.save(tokenRecord);
    return {
        refreshToken,
        expiresAt,
    };
};
// CREATE BOTH TOKENS
const createTokenPair = async (user) => ({
    accessToken: generateAccessToken(user),
    ...(await generateRefreshToken(user)),
});
// REGISTER CUSTOMER
export const register = async (data) => {
    const existingUser = await userRepository.findOne({
        where: { email: data.email },
        withDeleted: true,
    });
    if (existingUser) {
        throw createError("Email already registered", 409);
    }
    const customerRole = await roleRepository.findOne({
        where: { role_name: "User" },
    });
    if (!customerRole) {
        throw createError("user role not found", 500);
    }
    const hashedPassword = await bcrypt.hash(data.password, 12);
    const user = userRepository.create({
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        password: hashedPassword,
        phone: data.phone,
        role: customerRole,
    });
    let savedUser;
    try {
        savedUser = await userRepository.save(user);
    }
    catch (e) {
        if (e?.code === "23505")
            throw createError("Email already registered", 409);
        throw e;
    }
    return {
        user_id: savedUser.user_id,
        first_name: savedUser.first_name,
        last_name: savedUser.last_name,
        email: savedUser.email,
        role: customerRole.role_name,
    };
};
// LOGIN
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 12);
export const login = async (email, password) => {
    const user = await userRepository
        .createQueryBuilder("user")
        .addSelect("user.password")
        .leftJoinAndSelect("user.role", "role")
        .where("user.email = :email", { email })
        .getOne();
    const ok = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
    if (!user || !ok)
        throw createError("Invalid email or password", 401);
    const tokens = await createTokenPair(user);
    return {
        user: {
            user_id: user.user_id,
            first_name: user.first_name,
            last_name: user.last_name,
            email: user.email,
            role: user.role.role_name,
        },
        ...tokens,
    };
};
export const revokeAllUserTokens = async (user_id) => {
    await refreshRepository
        .createQueryBuilder()
        .update()
        .set({ revoked_at: new Date() })
        .where("user_id = :user_id AND revoked_at IS NULL", { user_id })
        .execute();
};
// REFRESH ACCESS TOKEN AND ROTATE REFRESH TOKEN
export const refreshAccessToken = async (oldToken) => {
    const { refreshSecret } = getSecrets();
    let decoded;
    try {
        const payload = jwt.verify(oldToken, refreshSecret);
        if (typeof payload === "string" ||
            payload.tokenType !== "refresh" ||
            !Number.isInteger(payload.user_id) ||
            typeof payload.tokenId !== "string") {
            throw createError("Invalid refresh token", 401);
        }
        decoded = payload;
    }
    catch {
        throw createError("Invalid or expired refresh token", 401);
    }
    const tokenHash = hashRefreshToken(oldToken);
    const storedToken = await refreshRepository.findOne({
        where: { token_hash: tokenHash },
        relations: { user: { role: true } },
    });
    if (!storedToken?.user ||
        storedToken.user.user_id !== decoded.user_id ||
        storedToken.expires_at <= new Date()) {
        throw createError("Invalid or expired refresh token", 401);
    }
    if (storedToken.revoked_at) {
        // A rotated token was presented again: assume theft, kill all sessions
        await revokeAllUserTokens(storedToken.user.user_id);
        throw createError("Refresh token reuse detected", 401);
    }
    // Revoke old refresh token only if it is still active.
    const revokeResult = await refreshRepository.update({
        refresh_token_id: storedToken.refresh_token_id,
        revoked_at: IsNull(),
    }, {
        revoked_at: new Date(),
    });
    if (revokeResult.affected !== 1) {
        throw createError("Refresh token already used", 401);
    }
    return createTokenPair(storedToken.user);
};
// LOGOUT
export const logout = async (refreshToken) => {
    const tokenHash = hashRefreshToken(refreshToken);
    await refreshRepository.update({
        token_hash: tokenHash,
        revoked_at: IsNull(),
    }, {
        revoked_at: new Date(),
    });
    return {
        message: "Logged out successfully",
    };
};
