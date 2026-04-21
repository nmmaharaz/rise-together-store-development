import { z } from "zod";

export const createFaqSchema = z.object({
  body: z.object({
    question: z.string({}).min(1, "Question is required"),
    answer: z.string({}).min(1, "answer is required"),
    isActive: z.boolean().optional(),
    order: z.number().optional(),
  }),
});

export const updateFaqSchema = z.object({
  body: z.object({
    question: z.string().optional(),
    answer: z.string().optional(),
    isActive: z.boolean().optional(),
    order: z.number().optional(),
  }),
});

export type CreateFaqInput = z.infer<typeof createFaqSchema>["body"];
export type UpdateFaqInput = z.infer<typeof updateFaqSchema>["body"];
