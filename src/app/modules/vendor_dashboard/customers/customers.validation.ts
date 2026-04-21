import { z } from "zod";

// UUID validation (Prisma IDs)
const uuid = z.string().uuid("Invalid ID format");

// ================================
// Get All Customers Validation
// ================================
export const getAllCustomersSchema = z.object({
  params: z.object({
    storeId: uuid,
  }),

  query: z.object({
    search: z.string().optional(),

    limit: z
      .string()
      .optional()
      .transform((val) => Number(val))
      .refine((val) => !val || val > 0, {
        message: "Limit must be positive",
      }),

    offset: z
      .string()
      .optional()
      .transform((val) => Number(val))
      .refine((val) => !val || val >= 0, {
        message: "Offset must be >= 0",
      }),

    sort: z.enum(["asc", "desc"]).optional(),
  }),
});

// ================================
// Customer ID validation
// ================================
export const customerIdSchema = z.object({
  params: z.object({
    customerId: uuid,
  }),
});

// ================================
// Customer Orders validation
// ================================
export const customerOrdersSchema = z.object({
  params: z.object({
    customerId: uuid,
  }),

  query: z.object({
    storeId: uuid,

    limit: z
      .string()
      .optional()
      .transform((val) => Number(val))
      .refine((val) => !val || val > 0),

    offset: z
      .string()
      .optional()
      .transform((val) => Number(val))
      .refine((val) => !val || val >= 0),
  }),
});