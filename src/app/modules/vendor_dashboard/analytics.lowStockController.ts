// ============================================
// FILE: src/modules/analytics/analytics.lowStockController.ts
// PURPOSE: Low stock alert management
// ============================================

import { Request, Response } from 'express';
import catchAsync from '../../../utils/catchAsync';
import sendResponse from '../../../utils/sendResponse';
import { sendLowStockAlert } from './analytics.lowStock';
import { prisma } from '../../lib/prisma';

/**
 * Enable low stock alerts for a store
 */
export const enableLowStockAlerts = catchAsync(async (req: Request, res: Response) => {
  const storeId = req.params.storeId as string;
  const { threshold } = req.body;

  const settings = await prisma.lowStockAlertSettings.upsert({
    where: { storeId },
    update: {
      enabled: true,
      threshold: threshold || 20,
    },
    create: {
      storeId,
      enabled: true,
      threshold: threshold || 20,
    },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Low stock alerts enabled successfully',
    data: settings,
  });
});

/**
 * Disable low stock alerts for a store
 */
export const disableLowStockAlerts = catchAsync(async (req: Request, res: Response) => {
const storeId = req.params.storeId as string;
  const settings = await prisma.lowStockAlertSettings.upsert({
    where: { storeId },
    update: { enabled: false },
    create: {
      storeId,
      enabled: false,
    },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Low stock alerts disabled successfully',
    data: settings,
  });
});

/**
 * Update threshold
 */
export const updateLowStockThreshold = catchAsync(async (req: Request, res: Response) => {
const storeId = req.params.storeId as string;
  const { threshold } = req.body;

  if (!threshold || threshold < 0) {
    return sendResponse(res, {
      statusCode: 400,
      success: false,
      message: 'Valid threshold is required',
      data: null,
    });
  }

  const settings = await prisma.lowStockAlertSettings.upsert({
    where: { storeId },
    update: { threshold },
    create: {
      storeId,
      threshold,
      enabled: true,
    },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Low stock threshold updated successfully',
    data: settings,
  });
});

/**
 * Get low stock alert settings
 */
export const getLowStockAlertSettings = catchAsync(async (req: Request, res: Response) => {
const storeId = req.params.storeId as string;
  const settings = await prisma.lowStockAlertSettings.findUnique({
    where: { storeId },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Low stock alert settings retrieved successfully',
    data: settings || { enabled: false, threshold: 20 },
  });
});

/**
 * Send test low stock alert
 */
export const sendTestLowStockAlert = catchAsync(async (req: Request, res: Response) => {
const storeId = req.params.storeId as string;
  await sendLowStockAlert(storeId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Test low stock alert sent successfully',
    data: null,
  });
});

/**
 * Get low stock alert history
 */
export const getLowStockAlertHistory = catchAsync(async (req: Request, res: Response) => {
const storeId = req.params.storeId as string;
  const logs = await prisma.lowStockAlertLog.findMany({
    where: { storeId },
    orderBy: { sentAt: 'desc' },
    take: 20,
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Low stock alert history retrieved successfully',
    data: logs,
  });
});

/**
 * Get notifications for user
 */
export const getNotifications = catchAsync(async (req: Request, res: Response) => {
  const user = (req as any).user;

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Notifications retrieved successfully',
    data: {
      notifications,
      unreadCount,
    },
  });
});

/**
 * Mark notification as read
 */
export const markNotificationAsRead = catchAsync(async (req: Request, res: Response) => {
  const id  = req.params.id as string;
  const user = (req as any).user;

  const notification = await prisma.notification.updateMany({
    where: {
      id,
      userId: user.id,
    },
    data: { isRead: true },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Notification marked as read',
    data: notification,
  });
});

/**
 * Mark all notifications as read
 */
export const markAllNotificationsAsRead = catchAsync(async (req: Request, res: Response) => {
  const user = (req as any).user;

  await prisma.notification.updateMany({
    where: {
      userId: user.id,
      isRead: false,
    },
    data: { isRead: true },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'All notifications marked as read',
    data: null,
  });
});