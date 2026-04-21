// ============================================
// FILE: src/modules/admin_dashboard/overview/overview.validation.ts
// PURPOSE: Admin overview request validation
// ============================================

import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import validateRequest from '../../../middlewares/validateRequest';



// Validation for queries with limit parameter
export const validateLimitQuery = validateRequest(
  z.object({
    params: z.object({}),
    query: z.object({
      limit: z.coerce.number().min(1).max(50).optional(),
    }),
    body: z.object({}),
  })
);

// Validation for overview request (no params needed)
export const validateOverviewRequest = validateRequest(
  z.object({
    params: z.object({}).optional(),
    query: z.object({}).optional(),
    body: z.object({}).optional(),
  })
);