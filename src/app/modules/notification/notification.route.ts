import { Router } from "express";
import { NotificationController } from "./notification.controller";
import { authenticate } from "../../middlewares/auth";

const router = Router();


router.post("/", authenticate, NotificationController.sendNotification);
// my notifications
router.get("/me", authenticate, NotificationController.getMyNotifications);

router.post(
  "/test-email",
  authenticate,
  NotificationController.testEmailNotification
);

// toggle email notification for on/off
router.patch(
  "/me/email-notification",
  authenticate,
  NotificationController.toggleEmailNotification
);

// mark read
router.patch("/:id/read", authenticate, NotificationController.markAsRead);

// mark all read
router.patch("/me/read-all", authenticate, NotificationController.markAllAsRead);

export const NotificationRoutes = router;