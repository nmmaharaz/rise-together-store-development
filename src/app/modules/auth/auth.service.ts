// src/auth/auth.service.ts
//
// Handles auth for BOTH platform users and store customers.
//
// Every function accepts optional storeId:
//   storeId = null/undefined → platform user (vendor/admin) → customerStoreId: null
//   storeId = "xyz"          → store customer               → customerStoreId: "xyz"
//
// The caller (controller) passes req.store?.id which is:
//   null  when host = risetogether.com
//   "xyz" when host = food.risetogether.com or food.com

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import httpStatus from "http-status";

import config from "../../config";
import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";

import {
  SignupRequest,
  SigninRequest,
  ForgotPasswordRequest,
} from "./auth.validation";

import { generateAccessToken, generateRefreshToken } from "../../../utils/jwt";
import {
  sendEmailVerificationCode,
  sendPasswordResetEmail,
} from "../../../utils/sentVerificationEmail";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function hashCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

// Builds the correct where clause based on whether this is a platform user or store customer
// Platform user:  { email, customerStoreId: null }
// Store customer: { email_customerStoreId: { email, customerStoreId: storeId } }
function buildEmailWhere(email: string, storeId: string | null) {
  if (!storeId) {
    // Platform user — findFirst because email alone is no longer @unique
    return { email, customerStoreId: null as null };
  }
  // Store customer — use compound unique key
  return {
    email_customerStoreId: {
      email,
      customerStoreId: storeId,
    },
  };
}

// ─── Register ─────────────────────────────────────────────────────────────────

const registerUser = async (
  payload: SignupRequest,
  storeId: string | null = null,
) => {
  const { name, email, password } = payload;

  // Platform users get FREE-VENDOR role, store customers get CUSTOMER role
  const roleName = storeId ? "CUSTOMER" : "FREE-VENDOR";

  const role = await prisma.role.findUnique({ where: { name: roleName } });
  if (!role) throw new Error(`Role ${roleName} not found`);

  // Check for existing user
  const existing = storeId
    ? await prisma.user.findUnique({
        where: { email_customerStoreId: { email, customerStoreId: storeId } },
      })
    : await prisma.user.findFirst({
        where: { email, customerStoreId: null },
      });

  if (existing) {
    throw new ApiError(httpStatus.CONFLICT, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const code = generateCode();
  const hashedCode = hashCode(code);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      roleId: role.id,
      customerStoreId: storeId, // null for platform, storeId for customer
      emailVerified: false,
      emailVerificationCode: hashedCode,
      emailVerificationExpiry: expiresAt,
    },
    select: { id: true, name: true, email: true },
  });

  await sendEmailVerificationCode(email, code);

  return {
    message: "Registration successful. Verification code sent to email.",
    user,
  };
};

// ─── Verify Email ─────────────────────────────────────────────────────────────

const verifyEmail = async (
  email: string,
  submittedCode: string,
  storeId: string | null = null,
) => {
  const user = storeId
    ? await prisma.user.findUnique({
        where: { email_customerStoreId: { email, customerStoreId: storeId } },
        include: { role: true },
      })
    : await prisma.user.findFirst({
        where: { email, customerStoreId: null },
        include: { role: true },
      });

  if (!user || !user.emailVerificationCode || !user.emailVerificationExpiry) {
    throw new Error("No verification request found.");
  }

  if (user.emailVerificationExpiry < new Date()) {
    throw new Error("Verification code expired.");
  }

  if (hashCode(submittedCode) !== user.emailVerificationCode) {
    throw new Error("Invalid verification code.");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerified: true,
      emailVerificationCode: null,
      emailVerificationExpiry: null,
    },
  });

  const accessToken = generateAccessToken({
    userId: user.id,
    role: user.role.name,
    type: user.role.type,
  });

  const refreshToken = generateRefreshToken({
    userId: user.id,
  });

  return {
    message: "Email verified successfully",
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      role: user.role.name,
    },
  };
};

// ─── Resend Verification Email ────────────────────────────────────────────────

const resendVerificationEmail = async (
  email: string,
  storeId: string | null = null,
) => {
  if (!email) throw new ApiError(httpStatus.BAD_REQUEST, "Email is required");

  const user = storeId
    ? await prisma.user.findUnique({
        where: { email_customerStoreId: { email, customerStoreId: storeId } },
      })
    : await prisma.user.findFirst({
        where: { email, customerStoreId: null },
      });

  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  if (user.emailVerified)
    throw new ApiError(httpStatus.BAD_REQUEST, "Email already verified");

  const code = generateCode();
  const hashedCode = hashCode(code);
  const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerificationCode: hashedCode,
      emailVerificationExpiry: expiresAt,
    },
  });

  await sendEmailVerificationCode(user.email, code);

  return { message: "Verification code resent successfully" };
};

// ─── Login ────────────────────────────────────────────────────────────────────

const loginUser = async (
  payload: SigninRequest,
  storeId: string | null = null,
) => {
  const { email, password } = payload;

  const user = storeId
    ? await prisma.user.findUnique({
        where: { email_customerStoreId: { email, customerStoreId: storeId } },
        include: { role: true },
      })
    : await prisma.user.findFirst({
        where: { email, customerStoreId: null },
        include: { role: true },
      });

  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  if (!user.emailVerified) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Please verify your email before logging in",
    );
  }

  if (!user.isActive || user.isDeleted) {
    throw new ApiError(httpStatus.FORBIDDEN, "Account is inactive");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch)
    throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid credentials");

  const accessToken = generateAccessToken({
    userId: user.id,
    role: user.role.name,
    type: user.role.type,
  });

  const refreshToken = generateRefreshToken({ userId: user.id });

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, email: user.email, role: user.role.name },
  };
};

// ─── Refresh Token ────────────────────────────────────────────────────────────

const refreshAccessToken = async (
  refreshToken: string,
  storeId: string | null = null,
) => {
  if (!refreshToken)
    throw new ApiError(httpStatus.UNAUTHORIZED, "Refresh token missing");

  let decoded: { userId: string };

  try {
    decoded = jwt.verify(refreshToken, config.jwt_refresh_secret as string) as {
      userId: string;
    };
  } catch {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Invalid or expired refresh token",
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    include: { role: true },
  });

  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  // Extra safety for store customers — verify they belong to this store
  if (storeId && user.customerStoreId !== storeId) {
    throw new ApiError(httpStatus.FORBIDDEN, "Token does not match store");
  }

  const newAccessToken = generateAccessToken({
    userId: user.id,
    role: user.role.name,
    type: user.role.type,
  });
  const newRefreshToken = generateRefreshToken({ userId: user.id });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

// ─── Logout ───────────────────────────────────────────────────────────────────

const logoutUser = async () => {
  return { message: "Logged out successfully" };
};

// ─── Forgot Password ──────────────────────────────────────────────────────────

const forgotPassword = async (
  payload: ForgotPasswordRequest,
  storeId: string | null = null,
) => {
  const { email } = payload;

  const user = storeId
    ? await prisma.user.findUnique({
        where: { email_customerStoreId: { email, customerStoreId: storeId } },
      })
    : await prisma.user.findFirst({
        where: { email, customerStoreId: null },
      });

  // Safer response — avoid user enumeration
  if (!user || !user.emailVerified) {
    return { message: "If the email exists, a reset code has been sent." };
  }

  const code = generateCode();
  const hashedCode = hashCode(code);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordResetCode: hashedCode,
      passwordResetCodeExpiry: expiresAt,
    },
  });

  await sendPasswordResetEmail(email, code);

  return { message: "If the email exists, a reset code has been sent." };
};

// ─── Verify Reset Code ────────────────────────────────────────────────────────

const verifyResetCode = async (
  email: string,
  submittedCode: string,
  storeId: string | null = null,
) => {
  if (!email || !submittedCode) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email and code are required");
  }

  const user = storeId
    ? await prisma.user.findUnique({
        where: { email_customerStoreId: { email, customerStoreId: storeId } },
      })
    : await prisma.user.findFirst({
        where: { email, customerStoreId: null },
      });

  if (!user || !user.passwordResetCode || !user.passwordResetCodeExpiry) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "No reset request found. Please request a new code.",
    );
  }

  if (user.passwordResetCodeExpiry < new Date()) {
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordResetCode: null, passwordResetCodeExpiry: null },
    });
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Reset code has expired. Please request a new one.",
    );
  }

  if (hashCode(submittedCode) !== user.passwordResetCode) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid reset code");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordResetCode: null, passwordResetCodeExpiry: null },
  });

  // storeId baked into token so resetPassword can verify store context
  const verifiedToken = jwt.sign(
    { userId: user.id, storeId, purpose: "password_reset_verified" },
    config.jwt_secret as string,
    { expiresIn: "10m" },
  );

  return verifiedToken;
};

// ─── Reset Password ───────────────────────────────────────────────────────────

const resetPassword = async (token: string, newPassword: string) => {
  if (!token) {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Session expired. Please start over.",
    );
  }
  if (!newPassword) {
    throw new ApiError(httpStatus.BAD_REQUEST, "New password is required");
  }

  let decoded: { userId: string; storeId: string | null; purpose: string };

  try {
    decoded = jwt.verify(token, config.jwt_secret as string) as {
      userId: string;
      storeId: string | null;
      purpose: string;
    };
  } catch {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Session expired. Please start over.",
    );
  }

  if (decoded.purpose !== "password_reset_verified") {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Please verify your reset code first.",
    );
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: decoded.userId },
    data: { password: hashedPassword },
  });

  return { message: "Password updated successfully" };
};

// ─── Change Password ──────────────────────────────────────────────────────────

const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string,
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!currentPassword || !newPassword) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Both passwords are required");
  }

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  // check current password
  const isMatch = await bcrypt.compare(currentPassword, user.password);

  const isSame = await bcrypt.compare(newPassword, user.password);
  if (isSame)
    throw new Error("New password cannot be the same as current password");
  if (!isMatch) {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Current password is incorrect",
    );
  }

  // prevent same password
  const isSamePassword = await bcrypt.compare(newPassword, user.password);

  if (isSamePassword) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "New password cannot be same as current password",
    );
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: userId },
    data: {
      password: hashedPassword,
    },
  });

  return {
    message: "Password changed successfully",
  };
};

// ─── Get Current User (Auth / Me) ───────────────────────────────────────────

const getCurrentUser = async (
  userId: string,
  storeId: string | null = null,
) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
      store: true, // if relation exists
    },
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Extra safety for store customers
  if (storeId && user.customerStoreId !== storeId) {
    throw new ApiError(403, "User does not belong to this store");
  }

  return user;
};

// ─── Exports ──────────────────────────────────────────────────────────────────

export const authServices = {
  registerUser,
  verifyEmail,
  resendVerificationEmail,
  loginUser,
  refreshAccessToken,
  logoutUser,
  forgotPassword,
  verifyResetCode,
  resetPassword,
  changePassword,
  getCurrentUser,
};
