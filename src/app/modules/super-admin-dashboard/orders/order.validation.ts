import { z } from 'zod';

export const getOrdersQuerySchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['UNPAID', 'PAID', 'FAILED']).optional(),
  storeId: z.string().uuid().optional(),
  search: z.string().trim().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sortBy: z.enum(['createdAt', 'totalAmount']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const orderIdParamSchema = z.object({
  id: z.string().uuid('Invalid order ID'),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
});

export const getOrdersValidationSchema = z.object({
  params: z.object({}).optional(),
  query: getOrdersQuerySchema,
  body: z.object({}).optional(),
});

export const orderIdValidationSchema = z.object({
  params: orderIdParamSchema,
  query: z.object({}).optional(),
  body: z.object({}).optional(),
});

export const updateOrderStatusValidationSchema = z.object({
  params: orderIdParamSchema,
  query: z.object({}).optional(),
  body: updateOrderStatusSchema,
});

export type GetOrdersQuery = z.infer<typeof getOrdersQuerySchema>;