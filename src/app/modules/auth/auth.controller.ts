// src/auth/auth.controller.ts
//
// One controller handles both platform users and store customers.
//
// Key line in every function:
//   const storeId = req.store?.id ?? null;
//
//   req.store = null  → platform user  (host = risetogether.com)
//   req.store = {...} → store customer (host = food.risetogether.com or food.com)
//
// This storeId is passed to every service function.
// The service decides the correct DB query based on it.

import { Request, Response } from "express";
import catchAsync from "../../../utils/catchAsync";
import { SignupRequest, SigninRequest } from "./auth.validation";
import { authServices } from "./auth.service";
import config from "../../config";

// ─── Cookie helpers ───────────────────────────────────────────────────────────

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
};

function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
) {
  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    // maxAge: 15 * 60 * 1000,
    maxAge: 15 * 24 * 60 * 60 * 1000,
  });

  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    // maxAge: 7 * 24 * 60 * 60 * 1000,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookies(res: Response) {
  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);
  res.clearCookie("passwordResetVerified", cookieOptions);
}

// ─── Signup ───────────────────────────────────────────────────────────────────

const signup = catchAsync(
  async (req: Request<{}, {}, SignupRequest>, res: Response) => {
    const storeId = req.store?.id ?? null;

    const result = await authServices.registerUser(req.body, storeId);

    res.status(201).json({
      success: true,
      message:
        "Registration successful. A 6-digit verification code has been sent to your email.",
      data: result,
    });
  },
);

// ─── Verify Email ─────────────────────────────────────────────────────────────

const verifyEmail = catchAsync(async (req: Request, res: Response) => {
  const { email, code } = req.body;
  const storeId = req.store?.id ?? null;

  if (!email || !code) {
    res.status(400).json({
      success: false,
      message: "Email and verification code are required",
    });
    return;
  }

  const result = await authServices.verifyEmail(email, code, storeId);

  setAuthCookies(res, result.accessToken, result.refreshToken);

  res.status(200).json({
    success: true,
    message: result.message,
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    user: result.user,
    subdomain: req.store?.subdomain || null, 
    fullDomain: req.store
      ? `${req.store.subdomain}.${config.frontend_url}`
      : null,
  });
});

// ─── Resend Verification ──────────────────────────────────────────────────────

const resendEmailVerification = catchAsync(
  async (req: Request, res: Response) => {
    const { email } = req.body;
    const storeId = req.store?.id ?? null;

    if (!email) {
      res.status(400).json({
        success: false,
        message: "Email is required",
      });
      return;
    }

    const result = await authServices.resendVerificationEmail(email, storeId);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  },
);

// ─── Signin ───────────────────────────────────────────────────────────────────

const signin = catchAsync(
  async (req: Request<{}, {}, SigninRequest>, res: Response) => {
    const storeId = req.store?.id ?? null;

    const result = await authServices.loginUser(req.body, storeId);

    setAuthCookies(res, result.accessToken, result.refreshToken);

    res.status(200).json({
      success: true,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      user: result.user,
      subdomain: req.store?.subdomain || null, // <-- send subdomain here
      fullDomain: req.store
        ? `${req.store.subdomain}.${config.frontend_url}`
        : null,
    });
  },
);

// ─── Refresh Token ────────────────────────────────────────────────────────────

const refreshToken = catchAsync(async (req: Request, res: Response) => {
  const rToken = req.cookies?.refreshToken;
  const storeId = req.store?.id ?? null;

  if (!rToken) {
    res.status(401).json({
      success: false,
      message: "Refresh token missing",
    });
    return;
  }

  const result = await authServices.refreshAccessToken(rToken, storeId);

  setAuthCookies(res, result.accessToken, result.refreshToken);

  res.status(200).json({
    success: true,
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  });
});

// ─── Logout ───────────────────────────────────────────────────────────────────

const logout = catchAsync(async (_req: Request, res: Response) => {
  await authServices.logoutUser();

  clearAuthCookies(res);

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

// ─── Forgot Password ──────────────────────────────────────────────────────────

const requestPasswordReset = catchAsync(async (req: Request, res: Response) => {
  const storeId = req.store?.id ?? null;

  const result = await authServices.forgotPassword(req.body, storeId);

  res.status(200).json({
    success: true,
    message: result.message,
  });
});

// ─── Verify Reset Code ────────────────────────────────────────────────────────

const verifyResetCode = catchAsync(async (req: Request, res: Response) => {
  const { email, code } = req.body;
  const storeId = req.store?.id ?? null;

  if (!email || !code) {
    res.status(400).json({
      success: false,
      message: "Email and code are required",
    });
    return;
  }

  const verifiedToken = await authServices.verifyResetCode(
    email,
    code,
    storeId,
  );

  res.cookie("passwordResetVerified", verifiedToken, {
    ...cookieOptions,
    maxAge: 10 * 60 * 1000,
  });

  res.status(200).json({
    success: true,
    message: "Code verified. You can now reset your password.",
  });
});

// ─── Reset Password ───────────────────────────────────────────────────────────

const resetPasswordController = catchAsync(
  async (req: Request, res: Response) => {
    const token = req.cookies?.passwordResetVerified;

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Please verify your reset code first.",
      });
      return;
    }

    const { newPassword } = req.body;

    if (!newPassword) {
      res.status(400).json({
        success: false,
        message: "New password is required",
      });
      return;
    }

    const result = await authServices.resetPassword(token, newPassword);

    res.clearCookie("passwordResetVerified", cookieOptions);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  },
);

// ─── Change Password ──────────────────────────────────────────────────────────

const changePasswordController = catchAsync(
  async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({
        success: false,
        message: "Current password and new password are required",
      });
      return;
    }

    const result = await authServices.changePassword(
      userId,
      currentPassword,
      newPassword,
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  },
);

// ─── Get Current User ( /auth/me ) ────────────────────────────────────────────

const getMe = catchAsync(async (req: Request, res: Response) => {
  const userId = (req as any).user?.userId;
  const storeId = req.store?.id ?? null;

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
    return;
  }

  const user = await authServices.getCurrentUser(userId, storeId);

  res.status(200).json({
    success: true,
    data: user,
  });
});

export const authController = {
  signup,
  signin,
  verifyEmail,
  resendEmailVerification,
  refreshToken,
  logout,
  requestPasswordReset,
  verifyResetCode,
  resetPasswordController,
  changePasswordController,
  getMe,
};
