import { z } from "zod";

export const FlashSaleValidation = {
  createFlashSaleZodSchema: z.object({
    body: z
      .object({
        title: z
          .string()
          .min(1, "Title is required")
          .min(3, "Title must be at least 3 characters"),

        startDate: z.coerce.date({
          message: "Invalid start date",
        }),

        endDate: z.coerce.date({
          message: "Invalid end date",
        }),

        discountTag: z.string().optional(),
      })
      .refine((data) => data.endDate > data.startDate, {
        message: "End date must be after start date",
        path: ["endDate"],
      }),
  }),

  updateFlashSaleZodSchema: z.object({
    body: z.object({
      title: z.string().optional(),

      startDate: z.coerce.date().optional(),
      endDate: z.coerce.date().optional(),

      discountTag: z.string().optional(),
      isActive: z.boolean().optional(),
    }),
  }),

  addProductToFlashSaleZodSchema: z.object({
    body: z.object({
      flashSaleId: z.string().min(1, "Flash Sale ID is required"),

      productId: z.string().min(1, "Product ID is required"),

      variantId: z.string().optional(),

      salePrice: z.coerce
        .number()
        .positive("Sale price must be positive"),

      oldPrice: z.coerce
        .number()
        .positive("Old price must be positive"),

      stock: z.coerce
        .number()
        .int("Stock must be an integer")
        .min(1, "Stock must be at least 1"),
    }),
  }),
};