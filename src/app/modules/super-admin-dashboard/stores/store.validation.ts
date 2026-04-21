import { StoreStatus } from '@prisma/client';
import { z } from 'zod';

export const getStoresQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'SUSPENDED', 'DELETED']).optional(),
  search: z.string().trim().optional(),
  categoryId: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sortBy: z.enum(['createdAt', 'name']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const storeIdParamSchema = z.object({
  id: z.string().uuid('Invalid store ID'),
});

// store.validation.ts

export const patchStoreSchema = z.object({
  name: z.string().min(1).optional(),
  slug: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  logo: z.string().url().optional().nullable(),
  publicId: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  businessId: z.string().optional().nullable(),
  country: z.string().optional().nullable(),
  subdomain: z.string().optional().nullable(),
  status: z.nativeEnum(StoreStatus).optional(),
  isActive: z.boolean().optional(),
  categoryId: z.string().optional(),
});

export type PatchStoreInput = z.infer<typeof patchStoreSchema>;

export type GetStoresQuery = z.infer<typeof getStoresQuerySchema>;