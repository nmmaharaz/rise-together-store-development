import { z } from "zod";

export const ProductValidation = {
  createProductZodSchema: z.object({
    body: z.object({
      status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
      name: z.string().min(3, "Product name must be at least 3 characters"),
      description: z.string().optional(),
      brand: z.string().optional(),
      isFeatured: z.boolean().optional(),
      storeId: z.string().min(1, "Store ID is required"),
      categoryId: z.string().min(1, "Category ID is required"),
      tags: z.array(z.string()).optional().default([]),
      productMedia: z.array(z.any()).optional(),
      variants: z.array(
        z.object({
          sku: z.string().min(1, "SKU is required"),
          price: z.number().positive("Price must be positive"),
          basePrice: z.number().nonnegative().optional(),
          stock: z.number().int().nonnegative().optional().default(0),
          isDefault: z.boolean().optional().default(false),
          variantMedia: z.array(
            z.object({
              url: z.string(),
              type: z.enum(["image", "video"]),
              isMain: z.boolean().optional(),
            })
          ).optional(),
          attributes: z.array(
            z.object({
              attribute: z.string().min(1),
              value: z.string().min(1),
            })
          ).min(1, "At least one attribute is required"),
        })
      ).min(1, "At least one variant is required"),
    }),
  }),

  updateProductZodSchema: z.object({
    body: z.object({
      status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
      name: z.string().min(3).optional(),
      description: z.string().optional(),
      brand: z.string().optional(),
      storeId: z.string().optional(),
      categoryId: z.string().optional(),
      tags: z.array(z.string()).optional(),
      productMedia: z.array(z.any()).optional(),
      variants: z.array(
        z.object({
          sku: z.string().min(1, "SKU is required"),
          price: z.number().positive("Price must be positive"),
          basePrice: z.number().nonnegative().optional(),
          weight: z.number().nonnegative().optional(),
          stock: z.number().int().nonnegative().optional().default(0),
          isDefault: z.boolean().optional().default(false),
          variantMedia: z.array(
            z.object({
              url: z.string(),
              type: z.enum(["image", "video"]),
              isMain: z.boolean().optional(),
            })
          ).optional(),
          attributes: z.array(
            z.object({
              attribute: z.string().min(1),
              value: z.string().min(1),
            })
          ).min(1, "At least one attribute is required"),
        })
      ).optional(),
    }),
  }),
};