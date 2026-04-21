import { z } from "zod";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const OrderStatusEnum = z.enum([
  "PLACED",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
  "RETURNED",
]);

const PaymentStatusEnum = z.enum([
  "UNPAID",
  "PAID",
  "FAILED",
  "REFUNDED",
  "PARTIAL_REFUND",
]);

const orderAccessSchema = z.object({
  params: z.object({
    id: z.string().regex(uuidRegex, "Invalid order id"),
  }),
});

const createOrderZodSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          productVariantId: z
            .string()
            .trim()
            .min(1, "productVariantId is required"),
          quantity: z.coerce
            .number()
            .int()
            .positive("quantity must be greater than 0"),
        }),
      )
      .min(1, "At least one item is required"),

    paymentMethod: z.enum(["COD", "ONLINE", "SSLCOMMERZ", "BKASH"]),

    couponCode: z.string().trim().optional(),

    deliveryAddress: z
      .string()
      .trim()
      .min(1, "deliveryAddress is required"),

    recipientName: z.string().trim().min(1, "recipientName is required"),

    recipientPhone: z.string().trim().min(1, "recipientPhone is required"),

    recipientEmail: z
      .string()
      .trim()
      .email("recipientEmail must be a valid email")
      .optional(),

    deliveryType: z.coerce.number().int().positive().optional(),
    itemType: z.coerce.number().int().positive().optional(),
  }),
});

const updateOrderZodSchema = z.object({
  params: z.object({
    id: z.string().regex(uuidRegex, "Invalid order id"),
  }),
  body: z
    .object({
      status: OrderStatusEnum.optional(),
      paymentStatus: PaymentStatusEnum.optional(),
    })
    .refine(
      (data) => data.status !== undefined || data.paymentStatus !== undefined,
      {
        message: "At least one field must be provided",
      },
    ),
});

export const OrderValidation = {
  orderAccessSchema,
  createOrderZodSchema,
  updateOrderZodSchema,
};