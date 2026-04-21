import { z } from 'zod';

export const getSubscriptionsQuerySchema = z.object({
  status: z.enum(['PENDING', 'ACTIVE', 'EXPIRED', 'CANCELLED']).optional(),
  planId: z.string().uuid().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sortBy: z.enum(['createdAt', 'startDate', 'endDate']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const subscriptionIdParamSchema = z.object({
  id: z.string().uuid('Invalid subscription ID'),
});

export const changePlanSchema = z.object({
  planId: z.string().uuid('Invalid plan ID'),
  paymentMethod: z.string().min(1).default('BKASH'),
});

export const extendSubscriptionSchema = z.object({
  days: z.coerce.number().int().positive().min(1).max(365),
});

export type GetSubscriptionsQuery = z.infer<typeof getSubscriptionsQuerySchema>;