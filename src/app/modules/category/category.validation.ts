import { z } from "zod";

export const CategoryValidation = {
  createCategoryZodSchema: z.object({
    body: z.object({
      name: z.string().min(1, "Name is required"),
      description: z.string().optional(),
      metaTitle: z.string().optional(),
      metaDescription: z.string().optional(),
       isActive: z
        .union([z.boolean(), z.string()])
        .optional()
        .transform((val) => val === "true" || val === true),
    }),
  }),
  updateCategoryZodSchema: z.object({
    body: z.object({
      name: z.string().optional(),
      slug: z.string().optional(),
      description: z.string().optional(),
      metaTitle: z.string().optional(),
      metaDescription: z.string().optional(),
       isActive: z
        .union([z.boolean(), z.string()])
        .optional()
        .transform((val) => val === "true" || val === true),
    }),
  }),
};

// export type CategoryType = z.infer<typeof CategoryValidation>["createCategoryZodSchema"];

export type CreateCategoryInput = z.infer<
  typeof CategoryValidation.createCategoryZodSchema
>["body"];
export type UpdateCategoryInput = z.infer<
  typeof CategoryValidation.updateCategoryZodSchema
>["body"];
