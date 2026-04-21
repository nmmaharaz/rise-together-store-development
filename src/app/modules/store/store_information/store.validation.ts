import { z } from "zod";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const cuidRegex = /^c[^\s-]{8,}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const createStoreSchema = z.object({
  body: z.object({
    categoryId: z.string().regex(uuidRegex, "Category ID must be a valid ID"),
    name: z.string().min(2, "Store name must be at least 2 characters"),
    description: z.string().optional(),
    email: z.string().regex(emailRegex, "Invalid email address"),
    password: z.string().min(6).optional(), //
    phone: z.string().optional(),
    address: z.string().optional(),
    logo: z.string().optional(),
    businessId: z.string().optional(),
    country: z.string().optional(),
  }),
});

export const updateStoreSchema = z.object({
  body: z
    .object({
      name: z.string().min(2).optional(),
      description: z.string().optional(),
      email: z.string().regex(emailRegex, "Invalid email address").optional(),
      phone: z.string().optional(),
      address: z.string().optional(),
      logo: z.string().optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
});

export const storeIdSchema = z.object({
  params: z.object({
    id: z.string().regex(uuidRegex, "ID must be a valid UUID"),
  }),
});

export const storeSlugSchema = z.object({
  params: z.object({
    slug: z.string().min(1, "Slug is required"),
  }),
});

export type CreateStoreInput = z.infer<typeof createStoreSchema>["body"];
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>["body"];
export type StoreIdParam = z.infer<typeof storeIdSchema>;
