// src/auth/auth.routes.ts
//
// One route file handles both platform users and store customers.
//
// resolveStore runs on EVERY route:
//   host = risetogether.com          → req.store = null  (platform user)
//   host = food.risetogether.com     → req.store = { id, name } (store customer)
//   host = food.com                  → req.store = { id, name } (store customer)
//
// The controller reads req.store?.id and passes it to the service.
// No route URLs change — same endpoints work for both user types.

import { Router } from "express";
import validateRequest from "../../middlewares/validateRequest";
import { resolveStore } from "../../middlewares/resolveStore";
import { authenticate } from "../../middlewares/auth";
import { authController } from "./auth.controller";
import {
  signupSchema,
  signinSchema,
  forgotPasswordSchema,
} from "./auth.validation";

const router = Router();

// resolveStore runs on ALL routes
// It sets req.store = null for platform, req.store = { id } for store customers
router.use(resolveStore);

// ── Public routes ─────────────────────────────────────────────────────────────
router.post("/signup", validateRequest(signupSchema), authController.signup);
router.post("/verify-email", authController.verifyEmail);
router.post("/resend-verification", authController.resendEmailVerification);
router.post("/signin", validateRequest(signinSchema), authController.signin);
router.post("/refresh-token", authController.refreshToken);
router.post(
  "/forgot-password",
  validateRequest(forgotPasswordSchema),
  authController.requestPasswordReset,
);
router.post("/verify-reset-code", authController.verifyResetCode);
router.post("/reset-password", authController.resetPasswordController);

// ── Protected routes ──────────────────────────────────────────────────────────
router.get("/me", authenticate, authController.getMe);
router.post("/logout", authenticate, authController.logout);
router.post(
  "/change-password",
  authenticate,
  authController.changePasswordController,
);

export const authRoute = router;
