import express from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import { AdminController } from "./admin.settings.controller";

const router = express.Router();

router.get(
  "/settings",
  authenticate,
  authorize("ADMIN"),
  AdminController.getSettings
);

router.patch(
  "/settings/notifications",
  authenticate,
  authorize("ADMIN"),
  AdminController.toggleNotifications
);

router.post(
  "/email/broadcast",
  authenticate,
  authorize("ADMIN"),
  AdminController.broadcastEmail
);

export const AdminRoutes = router;