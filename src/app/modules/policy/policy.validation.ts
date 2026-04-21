import { z } from "zod";

export const createPolicySchema = z.object({
  body: z.object({
    title: z.string().min(1, "Title is required"),

    type: z.enum(["RETURN", "PRIVACY", "TERMS", "SHIPPING"], {
      message: "Policy type is required",
    }),

    content: z.string().min(1, "Content is required"),
    isActive: z.boolean().optional(),
  }),
});

export const updatePolicySchema = z.object({
  body: z.object({
    title: z.string().optional(),

    type: z.enum(["RETURN", "PRIVACY", "TERMS", "SHIPPING"]).optional(),

    content: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export type CreatePolicyInput = z.infer<typeof createPolicySchema>["body"];
export type UpdatePolicyInput = z.infer<typeof updatePolicySchema>["body"];
