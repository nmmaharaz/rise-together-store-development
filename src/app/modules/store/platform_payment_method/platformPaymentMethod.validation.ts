import { z } from "zod";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const createPaymentMethodSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Payment method name is required"),
  }),
});

export const togglePaymentMethodSchema = z.object({
  params: z.object({
    id: z.string().regex(uuidRegex, "Invalid ID"),
  }),
  body: z.object({
    isActive: z.boolean(),
  }),
});

export const paymentMethodIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(uuidRegex, "Invalid ID"),
  }),
});