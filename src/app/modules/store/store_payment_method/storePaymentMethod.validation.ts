import { z } from "zod";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const createStorePaymentMethodSchema = z.object({
  body: z.object({
    storeId: z.string().regex(uuidRegex, "Invalid store ID"),
    paymentMethodId: z.string().regex(uuidRegex, "Invalid payment method ID"),
    useOwnGateway: z.boolean().optional(),
  }),
});

export const toggleStorePaymentMethodSchema = z.object({
  params: z.object({
    id: z.string().regex(uuidRegex, "Invalid StorePaymentMethod ID"),
  }),
  body: z.object({
    isEnabled: z.boolean(),
    useOwnGateway: z.boolean().optional(),
  }),
});

export const storePaymentMethodIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(uuidRegex, "Invalid StorePaymentMethod ID"),
  }),
});