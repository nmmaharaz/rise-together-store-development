// ============================================
// FILE: src/modules/admin_dashboard/overview/overview.controller.ts
// PURPOSE: Admin overview HTTP handlers
// ============================================

import { Request, Response } from 'express';
import * as OverviewService from './overview.service';
import catchAsync from '../../../../utils/catchAsync';
import { getCache, setCache } from '../../../../utils/cache';
import sendResponse from '../../../../utils/sendResponse';

/**
 * Get complete admin overview dashboard
 */
export const getOverview = catchAsync(async (req: Request, res: Response) => {
  const cacheKey = 'admin:overview:complete';
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Overview retrieved from cache',
      data: cachedData,
    });
  }

  const data = await OverviewService.getCompleteOverview();
  await setCache(cacheKey, data, 300); // Cache for 5 minutes

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Admin overview retrieved successfully',
    data,
  });
});

/**
 * Get main metrics only (4 cards)
 */
export const getMainMetrics = catchAsync(async (req: Request, res: Response) => {
  const cacheKey = 'admin:overview:main-metrics';
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Main metrics retrieved from cache',
      data: cachedData,
    });
  }

  const data = await OverviewService.getMainMetrics();
  await setCache(cacheKey, data, 180); // Cache for 3 minutes

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Main metrics retrieved successfully',
    data,
  });
});

/**
 * Get revenue breakdown
 */
export const getRevenueBreakdown = catchAsync(async (req: Request, res: Response) => {
  const cacheKey = 'admin:overview:revenue-breakdown';
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Revenue breakdown retrieved from cache',
      data: cachedData,
    });
  }

  const data = await OverviewService.getRevenueBreakdown();
  await setCache(cacheKey, data, 120);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Revenue breakdown retrieved successfully',
    data,
  });
});

/**
 * Get store statistics
 */
export const getStoreStats = catchAsync(async (req: Request, res: Response) => {
  const cacheKey = 'admin:overview:store-stats';
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Store stats retrieved from cache',
      data: cachedData,
    });
  }

  const data = await OverviewService.getStoreStats();
  await setCache(cacheKey, data, 180);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Store statistics retrieved successfully',
    data,
  });
});

/**
 * Get pending stores for approval
 */
export const getPendingStores = catchAsync(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 5;

  const cacheKey = `admin:overview:pending-stores:${limit}`;
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Pending stores retrieved from cache',
      data: cachedData,
    });
  }

  const data = await OverviewService.getPendingStores(limit);
  await setCache(cacheKey, data, 120); // Cache for 2 minutes (approvals change frequently)

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Pending stores retrieved successfully',
    data,
  });
});

/**
 * Get subscription statistics
 */
export const getSubscriptionStats = catchAsync(async (req: Request, res: Response) => {
  const cacheKey = 'admin:overview:subscription-stats';
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Subscription stats retrieved from cache',
      data: cachedData,
    });
  }

  const data = await OverviewService.getSubscriptionStats();
  await setCache(cacheKey, data, 300);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Subscription statistics retrieved successfully',
    data,
  });
});

/**
 * Get recent payments
 */
export const getRecentPayments = catchAsync(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 5;

  const cacheKey = `admin:overview:recent-payments:${limit}`;
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Recent payments retrieved from cache',
      data: cachedData,
    });
  }

  const data = await OverviewService.getRecentPayments(limit);
  await setCache(cacheKey, data, 180);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Recent payments retrieved successfully',
    data,
  });
});

/**
 * Get quick stats
 */
export const getQuickStats = catchAsync(async (req: Request, res: Response) => {
  const cacheKey = 'admin:overview:quick-stats';
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Quick stats retrieved from cache',
      data: cachedData,
    });
  }

  const data = await OverviewService.getQuickStats();
  await setCache(cacheKey, data, 300);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Quick statistics retrieved successfully',
    data,
  });
});