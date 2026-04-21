import { z } from "zod";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const uuidSchema = z
  .string()
  .min(1, "ID is required")
  .regex(uuidRegex, "Invalid UUID format");

// COURIER ID PARAM
export const courierIdParamSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});

// CREATE COURIER
export const createCourierSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Courier name is required"),
    code: z.string().min(1, "Courier code is required").toUpperCase(),
    apiBaseUrl: z.string().url("Invalid API base URL").optional(),
    isActive: z.boolean().optional().default(true),
  }),
});

// UPDATE COURIER
export const updateCourierSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    code: z.string().min(1).toUpperCase().optional(),
    apiBaseUrl: z.string().url("Invalid API base URL").optional(),
    isActive: z.boolean().optional(),
  }),
});

// INFERRED TYPES
export type CourierIdParam = z.infer<typeof courierIdParamSchema>["params"];

export type CreateCourierInput = z.infer<typeof createCourierSchema>["body"];

export type UpdateCourierInput = z.infer<typeof updateCourierSchema>["body"];
