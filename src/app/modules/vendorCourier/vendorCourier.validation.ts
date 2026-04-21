import { z } from "zod";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const uuidSchema = z
  .string()
  .min(1, "ID is required")
  .regex(uuidRegex, "Invalid UUID format");

// STORE ID PARAM
export const storeIdParamSchema = z.object({
  params: z.object({
    storeId: uuidSchema,
  }),
});

// VENDOR COURIER ID PARAM
export const vendorCourierIdParamSchema = z.object({
  params: z.object({
    storeId: uuidSchema,
    id: uuidSchema,
  }),
});

// ADD VENDOR COURIER (only body validation)
export const addVendorCourierSchema = z.object({
  body: z.object({
    courierId: uuidSchema,
    apiKey: z.string().min(1, "API Key is required"),
    apiSecret: z.string().min(1, "API Secret is required"),
    storeIdPathao: z.string().optional(),
  }),
});

// UPDATE VENDOR COURIER (only body validation)
export const updateVendorCourierSchema = z.object({
  body: z.object({
    apiKey: z.string().optional(),
    apiSecret: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

// INFERRED TYPES
export type StoreIdParam = z.infer<typeof storeIdParamSchema>["params"];

export type VendorCourierIdParam = z.infer<
  typeof vendorCourierIdParamSchema
>["params"];

export type AddVendorCourierInput = z.infer<
  typeof addVendorCourierSchema
>["body"];

export type UpdateVendorCourierInput = z.infer<
  typeof updateVendorCourierSchema
>["body"];
