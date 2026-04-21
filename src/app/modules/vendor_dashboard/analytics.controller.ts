// ============================================
// FILE: src/modules/analytics/analytics.controller.ts
// PURPOSE: Analytics HTTP handlers (Functional style with middleware validation)
// ============================================

import { NextFunction, Request, Response } from "express";
import { getCache, setCache } from "../../../utils/cache";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import { prisma } from "../../lib/prisma";
import { sendWeeklyReport } from "./analytics.email";
import * as AnalyticsExport from "./analytics.export";
import * as AnalyticsService from "./analytics.service";
import { getStoreById as getStoreByIdService } from "./analytics.service";



// getDailyRevenue with date filtering for charts
export const getDailyRevenueController = catchAsync(async (req, res) => {
  const { storeId } = req.params;
  const { startDate, endDate } = req.query;

  const data = await AnalyticsService.getDailyRevenue(
    storeId as string,
    startDate as string,
    endDate as string
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Daily revenue retrieved",
    data,
  });
});

export const getStoreById = catchAsync(async (req: Request, res: Response) => {
  const result = await getStoreByIdService(req.params.id as string);  // ← aliased service call

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Store retrieved successfully",
    data: result,
  });
});


// ==========================================
// EMAIL REPORTS
// ==========================================

/**
 * Enable email reports for a store
 */
export const enableEmailReports = catchAsync(
  async (req: Request, res: Response) => {
    const  storeId  = req.params.storeId as string;
    const { frequency } = req.body as {
      frequency?: string;
      [key: string]: unknown;
    };

    const settings = await prisma.emailReportSettings.upsert({
      where: { storeId },
      update: {
        enabled: true,
        frequency: frequency || "WEEKLY",
      },
      create: {
        storeId,
        enabled: true,
        frequency: frequency || "WEEKLY",
      },
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Email reports enabled successfully",
      data: settings,
    });
  },
);


/**
 * Disable email reports for a store
 */
export const disableEmailReports = catchAsync(
  async (req: Request, res: Response) => {
 const  storeId  = req.params.storeId as string;
    const settings = await prisma.emailReportSettings.upsert({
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
      message: "Email reports disabled successfully",
      data: settings,
    });
  },
);

/**
 * Get email report settings
 */
export const getEmailReportSettings = catchAsync(
  async (req: Request, res: Response) => {
 const  storeId  = req.params.storeId as string;
    const settings = await prisma.emailReportSettings.findUnique({
      where: { storeId },
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Email report settings retrieved successfully",
      data: settings || { enabled: false, frequency: "WEEKLY" },
    });
  },
);

/**
 * Send test email report
 */
export const sendTestReport = catchAsync(
  async (req: Request, res: Response) => {
 const  storeId  = req.params.storeId as string;
    await sendWeeklyReport(storeId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Test report sent successfully",
      data: null,
    });
  },
);

/**
 * Get email report history
 */
export const getEmailReportHistory = catchAsync(
  async (req: Request, res: Response) => {
 const  storeId  = req.params.storeId as string;
    const logs = await prisma.emailReportLog.findMany({
      where: { storeId },
      orderBy: { sentAt: "desc" },
      take: 20,
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Email report history retrieved successfully",
      data: logs,
    });
  },
);

// ==========================================
// REVENUE ANALYTICS
// ==========================================

export const getRevenue = catchAsync(async (req: Request, res: Response) => {
 const  storeId  = req.params.storeId as string;
   const { dateRange, startDate, endDate, compare } = req.query;

  const cacheKey = `analytics:revenue:${storeId}:${dateRange}:${startDate}:${endDate}:${compare}`;
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Revenue data retrieved from cache",
      data: cachedData,
    });
  }

  const data = await AnalyticsService.getRevenueWithDateFilter(
    storeId,
    dateRange as string,
    startDate ? new Date(startDate as string) : undefined,
    endDate ? new Date(endDate as string) : undefined,
    compare === "true",
  );

  await setCache(cacheKey, data, 60);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Revenue data retrieved successfully",
    data,
  });
});

// ==========================================
// ORDER ANALYTICS
// ==========================================

export const getOrders = catchAsync(async (req: Request, res: Response) => {
 const  storeId  = req.params.storeId as string;
   const { dateRange, startDate, endDate } = req.query;

  const cacheKey = `analytics:orders:${storeId}:${dateRange}:${startDate}:${endDate}`;
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Order data retrieved from cache",
      data: cachedData,
    });
  }

  const data = await AnalyticsService.getOrdersWithDateFilter(
    storeId,
    dateRange as string,
    startDate ? new Date(startDate as string) : undefined,
    endDate ? new Date(endDate as string) : undefined,
  );

  await setCache(cacheKey, data, 60);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Order data retrieved successfully",
    data,
  });
});

export const getOverview = catchAsync(async (req: Request, res: Response) => {
 const  storeId  = req.params.storeId as string;
  const cacheKey = `analytics:overview:${storeId}`;
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Overview data retrieved from cache",
      data: cachedData,
    });
  }

  const data = await AnalyticsService.getDashboardOverview(storeId);
  await setCache(cacheKey, data, 120);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Overview data retrieved successfully",
    data,
  });
});

// ==========================================
// PRODUCT ANALYTICS
// ==========================================

export const getTopSellers = catchAsync(async (req: Request, res: Response) => {
 const  storeId  = req.params.storeId as string;
   const limit = req.query.limit ? Number(req.query.limit) : 10;

  const cacheKey = `analytics:top-sellers:${storeId}:${limit}`;
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Top sellers retrieved from cache",
      data: cachedData,
    });
  }

  const data = await AnalyticsService.getTopSellingProducts(storeId, limit);
  await setCache(cacheKey, data, 60);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Top sellers retrieved successfully",
    data,
  });
});

export const getTopRevenue = catchAsync(async (req: Request, res: Response) => {
   const  storeId  = req.params.storeId as string;
  const limit = req.query.limit ? Number(req.query.limit) : 10;

  const cacheKey = `analytics:top-revenue:${storeId}:${limit}`;
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Top revenue products retrieved from cache",
      data: cachedData,
    });
  }

  const data = await AnalyticsService.getTopRevenueProducts(storeId, limit);
  await setCache(cacheKey, data, 60);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Top revenue products retrieved successfully",
    data,
  });
});

export const getLowStock = catchAsync(async (req: Request, res: Response) => {
   const  storeId  = req.params.storeId as string;
  const threshold = req.query.threshold ? Number(req.query.threshold) : 30;

  const cacheKey = `analytics:low-stock:${storeId}:${threshold}`;
  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Low stock products retrieved from cache",
      data: cachedData,
    });
  }

  const data = await AnalyticsService.getLowStockProducts(storeId, threshold);
  await setCache(cacheKey, data, 60);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Low stock products retrieved successfully",
    data,
  });
});

export const getCategoryPerformance = catchAsync(
  async (req: Request, res: Response) => {
     const  storeId  = req.params.storeId as string;
    const cacheKey = `analytics:categories:${storeId}`;
    const cachedData = await getCache(cacheKey);

    if (cachedData) {
      return sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Category performance retrieved from cache",
        data: cachedData,
      });
    }

    const data = await AnalyticsService.getCategoryPerformance(storeId);
    await setCache(cacheKey, data, 60);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Category performance retrieved successfully",
      data,
    });
  },
);

// ==========================================
// CUSTOMER ANALYTICS
// ==========================================

export const getTopCustomers = catchAsync(
  async (req: Request, res: Response) => {
    const  storeId  = req.params.storeId as string;
    const limit = req.query.limit ? Number(req.query.limit) : 10;

    const cacheKey = `analytics:top-customers:${storeId}:${limit}`;
    const cachedData = await getCache(cacheKey);

    if (cachedData) {
      return sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Top customers retrieved from cache",
        data: cachedData,
      });
    }

    const data = await AnalyticsService.getTopCustomers(storeId, limit);
    await setCache(cacheKey, data, 60);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Top customers retrieved successfully",
      data,
    });
  },
);

export const getCustomerRetention = catchAsync(
  async (req: Request, res: Response) => {
    const  storeId  = req.params.storeId as string;

    const cacheKey = `analytics:retention:${storeId}`;
    const cachedData = await getCache(cacheKey);

    if (cachedData) {
      return sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Customer retention data retrieved from cache",
        data: cachedData,
      });
    }

    const data = await AnalyticsService.getCustomerRetention(storeId);
    await setCache(cacheKey, data, 120);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Customer retention data retrieved successfully",
      data,
    });
  },
);

export const getCustomerLifetimeValue = catchAsync(
  async (req: Request, res: Response) => {
     const  storeId  = req.params.storeId as string;

    const cacheKey = `analytics:ltv:${storeId}`;
    const cachedData = await getCache(cacheKey);

    if (cachedData) {
      return sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Customer lifetime value retrieved from cache",
        data: cachedData,
      });
    }

    const data = await AnalyticsService.getCustomerLifetimeValue(storeId);
    await setCache(cacheKey, data, 120);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Customer lifetime value retrieved successfully",
      data,
    });
  },
);

export const getRepeatPurchaseRate = catchAsync(
  async (req: Request, res: Response) => {
     const  storeId  = req.params.storeId as string;
    const cacheKey = `analytics:repeat-rate:${storeId}`;
    const cachedData = await getCache(cacheKey);

    if (cachedData) {
      return sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Repeat purchase rate retrieved from cache",
        data: cachedData,
      });
    }

    const data = await AnalyticsService.getRepeatPurchaseRate(storeId);
    await setCache(cacheKey, data, 120);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Repeat purchase rate retrieved successfully",
      data,
    });
  },
);

// ==========================================
// EXPORT FUNCTIONALITY
// ==========================================

export const exportRevenue = catchAsync(async (req: Request, res: Response) => {
   const  storeId  = req.params.storeId as string;
  const format = (req.query.format as string) || "csv";

  if (format !== "csv") {
    return sendResponse(res, {
      statusCode: 400,
      success: false,
      message: "Only CSV format is supported",
      data: null,
    });
  }

  await AnalyticsExport.exportRevenueCSV(storeId, res);
});

export const exportProducts = catchAsync(
  async (req: Request, res: Response) => {
     const  storeId  = req.params.storeId as string;
    await AnalyticsExport.exportProductsCSV(storeId, res);
  },
);

export const exportCustomers = catchAsync(
  async (req: Request, res: Response) => {
     const  storeId  = req.params.storeId as string;
    await AnalyticsExport.exportCustomersCSV(storeId, res);
  },
);

export const exportOverview = catchAsync(
  async (req: Request, res: Response) => {
    const  storeId  = req.params.storeId as string;
    await AnalyticsExport.exportOverviewCSV(storeId, res);
  },
);