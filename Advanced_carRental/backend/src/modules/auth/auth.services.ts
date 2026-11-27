import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { IsNull } from "typeorm";

import { AppDataSource } from "../../lib/config/db.js";
import { User } from "../../lib/entities/User.js";
import { Role } from "../../lib/entities/Role.js";
import { RefreshToken } from "../../lib/entities/RefreshToken.js";

const userRepository = AppDataSource.getRepository(User);
const roleRepository = AppDataSource.getRepository(Role);
const refreshRepository = AppDataSource.getRepository(RefreshToken);

const createError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

const getSecrets = () => {
  const accessSecret = process.env.JWT_SECRET;
  const refreshSecret = process.env.JWT_REFRESH_SECRET;

  if (!accessSecret || !refreshSecret) {
    throw new Error("JWT secrets are not configured");
  }

  return { accessSecret, refreshSecret };
};

// CREATE ACCESS TOKEN
const generateAccessToken = (user: User): string => {
  const { accessSecret } = getSecrets();

  return jwt.sign(
    {
      user_id: user.user_id,
      role: user.role.role_name,
      tokenType: "access",
    },
    accessSecret,
    { expiresIn: "10m" },
  );
};

// HASH REFRESH TOKEN
const hashRefreshToken = (token: string): string => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// GENERATE AND STORE REFRESH TOKEN
const generateRefreshToken = async (user: User) => {
  const { refreshSecret } = getSecrets();

  const refreshToken = jwt.sign(
    {
      user_id: user.user_id,
      tokenType: "refresh",
      tokenId: crypto.randomUUID(),
    },
    refreshSecret,
    { expiresIn: "7d" },
  );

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
const createTokenPair = async (user: User) => {
  const accessToken = generateAccessToken(user);

  const { refreshToken, expiresAt } = await generateRefreshToken(user);

  return {
    accessToken,
    refreshToken,
    expiresAt,
  };
};

// REGISTER CUSTOMER
export const register = async (data: {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
}) => {
  const existingUser = await userRepository.findOne({
    where: { email: data.email },
    withDeleted: true,
  });

  if (existingUser) {
    throw createError("Email already registered", 409);
  }

  const customerRole = await roleRepository.findOne({
    where: { role_name: "Customer" },
  });

  if (!customerRole) {
    throw createError("Customer role not found", 500);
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

  const savedUser = await userRepository.save(user);

  return {
    user_id: savedUser.user_id,
    first_name: savedUser.first_name,
    last_name: savedUser.last_name,
    email: savedUser.email,
    role: customerRole.role_name,
  };
};

// LOGIN
export const login = async (email: string, password: string) => {
  const user = await userRepository.findOne({
    where: { email },
    relations: {
      role: true,
    },
  });

  if (!user) {
    throw createError("Invalid email or password", 401);
  }

  const passwordMatch = await bcrypt.compare(password, user.password);

  if (!passwordMatch) {
    throw createError("Invalid email or password", 401);
  }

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

// REFRESH ACCESS TOKEN AND ROTATE REFRESH TOKEN
export const refreshAccessToken = async (oldToken: string) => {
  const { refreshSecret } = getSecrets();

  let decoded: jwt.JwtPayload;

  try {
    const payload = jwt.verify(oldToken, refreshSecret);

    if (
      typeof payload === "string" ||
      payload.tokenType !== "refresh" ||
      !Number.isInteger(payload.user_id) ||
      typeof payload.tokenId !== "string"
    ) {
      throw createError("Invalid refresh token", 401);
    }

    decoded = payload;
  } catch {
    throw createError("Invalid or expired refresh token", 401);
  }

  const tokenHash = hashRefreshToken(oldToken);

  const storedToken = await refreshRepository.findOne({
    where: {
      token_hash: tokenHash,
      revoked_at: IsNull(),
    },
    relations: {
      user: {
        role: true,
      },
    },
  });

  if (
    !storedToken ||
    storedToken.expires_at <= new Date() ||
    storedToken.user.user_id !== decoded.user_id
  ) {
    throw createError("Invalid or expired refresh token", 401);
  }

  // Revoke old refresh token only if it is still active.
  const revokeResult = await refreshRepository.update(
    {
      refresh_token_id: storedToken.refresh_token_id,
      revoked_at: IsNull(),
    },
    {
      revoked_at: new Date(),
    },
  );

  if (revokeResult.affected !== 1) {
    throw createError("Refresh token already used", 401);
  }

  return createTokenPair(storedToken.user);
};

// LOGOUT
export const logout = async (refreshToken: string) => {
  const tokenHash = hashRefreshToken(refreshToken);

  await refreshRepository.update(
    {
      token_hash: tokenHash,
      revoked_at: IsNull(),
    },
    {
      revoked_at: new Date(),
    },
  );

  return {
    message: "Logged out successfully",
  };
};
