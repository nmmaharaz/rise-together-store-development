import { z } from "zod";

export const createTrustBadgeValidation = z.object({
  params: z.object({
    storeId: z.string().min(1, "StoreId is required"),
  }),
  body: z.object({
    title: z.string().min(1, "Title is required"),
    subtitle: z.string().optional(),
    iconUrl: z.string().min(1, "Icon URL is required"),
    order: z.number().optional(),
  }),
});

export const updateTrustBadgeValidation = z.object({
  params: z.object({
    id: z.string().min(1, "Badge id is required"),
  }),
  body: z.object({
    title: z.string().optional(),
    subtitle: z.string().optional(),
    iconUrl: z.string().optional(),
    order: z.number().optional(),
  }),
});