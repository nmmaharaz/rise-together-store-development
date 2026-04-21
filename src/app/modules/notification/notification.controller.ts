import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import { prisma } from "../../lib/prisma";
import { NotificationService } from "./notification.service";

const sendNotification = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationService.createNotification(req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Notification sent",
    data: result,
  });
});

const getMyNotifications = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;

  const result = await NotificationService.getUserNotifications(userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "My notifications",
    data: result,
  });
});

//  user can toggle EMAIL notification
const toggleEmailNotification = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const { enabled } = req.body;

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { emailNotificationEnabled: Boolean(enabled) },
    select: { id: true, emailNotificationEnabled: true },
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Email notification setting updated",
    data: updated,
  });
});

const markAsRead = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await NotificationService.markAsRead(id as string);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Notification marked as read",
    data: result,
  });
});

const markAllAsRead = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;

  await NotificationService.markAllAsRead(userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "All notifications marked as read",
    data: null,
  });
});
const testEmailNotification = catchAsync(async (req, res) => {
  const userId = req.user!.userId;

  const result = await NotificationService.createNotification({
    userId,
    title: " Email Test",
    message: "This is a test email from Postman notification route.",
    type: "PAYMENT_SUCCESS",
  });

sendResponse(res, {
  statusCode: httpStatus.OK,
  success: true,
  message: "Test notification sent",
  data: result,
});;
});

export const NotificationController = {
  sendNotification,
  getMyNotifications,
  toggleEmailNotification,
  markAsRead,
  markAllAsRead,
  testEmailNotification
};