import { z } from "zod";

// 🔹 Base Menu Item Schema
const baseMenuItemSchema = z.object({
  label: z.string(),
  url: z.string().optional(),
  type: z.enum(["LINK", "CATEGORY", "PAGE", "EXTERNAL"]),
  order: z.number().optional(),
});

// 🔹 Base Menu Schema
const baseMenuSchema = z.object({
  title: z.string(),
  order: z.number().optional(),
  isMega: z.boolean().optional(),
  items: z.array(baseMenuItemSchema),
});

// 🔹 Base Navigation Body
const baseNavigationBody = z.object({
  logoUrl: z.string().optional(),
  showCart: z.boolean().optional(),
  showProfile: z.boolean().optional(),
  showSearch: z.boolean().optional(),
  menus: z.array(baseMenuSchema),
});

// ===============================
// ✅ CREATE VALIDATION
// ===============================
export const createNavigationValidation = z.object({
  body: baseNavigationBody,
  params: z.object({
    storeId: z.string(),
  }),
});

// ===============================
// ✅ UPDATE VALIDATION
// ===============================
export const updateNavigationValidation = z.object({
  body: baseNavigationBody
    .partial() // 🔥 make all optional
    .extend({
      menus: z
        .array(
          baseMenuSchema
            .partial()
            .extend({
              items: z.array(baseMenuItemSchema.partial()).optional(),
            })
        )
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),

  params: z.object({
    storeId: z.string(),
  }),
});