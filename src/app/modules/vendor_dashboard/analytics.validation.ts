// ============================================
// FILE: src/modules/analytics/analytics.validation.ts
// ============================================

import { z } from 'zod';
import validateRequest from '../../middlewares/validateRequest';

const dateRangePresets = [
  'today',
  'yesterday',
  'last_7_days',
  'last_30_days',
  'this_month',
  'last_month',
  'this_year',
  'custom',
] as const;

// =============================
// GLOBAL STORE PARAM VALIDATION
// =============================
export const validateStoreIdParam = validateRequest(
  z.object({
    params: z.object({
      storeId: z.string().uuid(),
    }).strict(),
  })
);

// =============================
// REUSABLE QUERY SCHEMAS
// =============================

const dateFilterSchema = z.object({
  dateRange: z.enum(dateRangePresets).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  compare: z.coerce.boolean().optional(),

  // ✅ ADD THESE
  period: z.enum(['daily', 'monthly', 'yearly']).optional(),
  year: z.coerce.number().optional(),
  month: z.coerce.number().min(1).max(12).optional(),
}).strict();


// =============================
// ROUTE VALIDATORS
// =============================

// Revenue
export const validateRevenue = validateRequest(
  z.object({
    query: dateFilterSchema,
  })
);

// Orders
export const validateOrders = validateRequest(
  z.object({
    query: dateFilterSchema,
  })
);

// Overview
export const validateOverview = validateRequest(
  z.object({
    query: dateFilterSchema,
  })
);

// Top Products
export const validateTopProducts = validateRequest(
  z.object({
    query: z.object({
      limit: z.coerce.number().min(1).max(50).default(10),
    }).strict(),
  })
);

// Low Stock
export const validateLowStock = validateRequest(
  z.object({
    query: z.object({
      threshold: z.coerce.number().min(0).optional(),
    }).strict(),
  })
);

// Export
export const validateExport = validateRequest(
  z.object({
    query: z.object({
      type: z.enum(['revenue', 'orders', 'products', 'overview']),
      format: z.enum(['csv', 'pdf']),
      startDate: z.coerce.date().optional(),
      endDate: z.coerce.date().optional(),
    }).strict(),
  })
);

// Email Reports
export const validateEmailBody = validateRequest(
  z.object({
    body: z.object({
      frequency: z.enum(['WEEKLY', 'MONTHLY']),
    }).strict(),
  })
);

// Threshold Update
export const validateThresholdBody = validateRequest(
  z.object({
    body: z.object({
      threshold: z.number().min(0),
    }).strict(),
  })
);