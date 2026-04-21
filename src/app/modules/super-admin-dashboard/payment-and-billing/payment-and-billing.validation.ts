import { z } from 'zod';

export const getPaymentsQuerySchema = z.object({
  paymentStatus: z.enum(['PAID', 'UNPAID', 'FAILED', 'REFUNDED']).optional(),
  paymentMethod: z.string().optional(),
  search: z.string().trim().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  minAmount: z.coerce.number().optional(),
  maxAmount: z.coerce.number().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sortBy: z.enum(['createdAt', 'amount', 'paidAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const paymentIdParamSchema = z.object({
  id: z.string().uuid('Invalid payment ID'),
});

export type GetPaymentsQuery = z.infer<typeof getPaymentsQuerySchema>;