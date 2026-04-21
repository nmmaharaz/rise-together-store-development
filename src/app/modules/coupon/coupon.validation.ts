import { z } from "zod";

const couponBodySchema = z.object({
  code: z.string().min(3).toUpperCase(),
  discountType: z.enum(["FLAT", "PERCENTAGE"]),
  discountValue: z.coerce.number().positive(),
  startDate: z.string().datetime().pipe(z.coerce.date()), 
  endDate: z.string().datetime().pipe(z.coerce.date()),
  usageLimit: z.coerce.number().int().positive().optional(),
  minOrderAmount: z.coerce.number().nonnegative().default(0),
  maxDiscount: z.coerce.number().nonnegative().optional(),
  isActive: z.boolean().optional().default(true),
  storeId: z.string().uuid(), 
  categoryId: z.string().optional(), 
  productId: z.string().optional(), 
});

export const CouponValidation = {
  createCouponSchema: z.object({
    body: couponBodySchema.refine(
      (data) => data.endDate > data.startDate,
      { message: "End date must be after start date", path: ["endDate"] }
    ),
  }),

  updateCouponSchema: z.object({
    body: couponBodySchema.partial(),
  }),

  validateCouponSchema: z.object({
    body: z.object({
      code: z.string().min(1, "Coupon code is required"),
      totalAmount: z.coerce.number().positive("Cart total is required"),
      context: z.object({
      storeId: z.string().optional(),
      productIds: z.array(z.string()).optional(),
      categoryIds: z.array(z.string()).optional(),
    }).optional().default({})
    }),
  }),

  couponIdSchema: z.object({
    params: z.object({
      id: z.string().min(1, "ID is required"),
    }),
  }),
};