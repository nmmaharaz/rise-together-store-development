import { z } from "zod";

export const createBrandValidation = z.object({
  params: z.object({
    storeId: z.string().min(1, "StoreId is required"),
  }),
  body: z.object({
    name: z.string().min(1, "Brand name is required"),
    logoUrl: z.string().min(1, "Logo URL is required"),
    website: z.string().optional(),
    order: z.number().optional(),
  }),
});

export const updateBrandValidation = z.object({
  params: z.object({
    id: z.string().min(1, "Brand id is required"),
  }),
  body: z.object({
    name: z.string().optional(),
    logoUrl: z.string().optional(),
    website: z.string().optional(),
    order: z.number().optional(),
  }),
});

export type CreateBrandInput = z.infer<typeof createBrandValidation>["body"];
export type UpdateBrandInput = z.infer<typeof updateBrandValidation>["body"];
