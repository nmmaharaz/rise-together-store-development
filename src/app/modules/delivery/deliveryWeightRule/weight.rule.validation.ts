import { z } from "zod";

export const createWeightRuleSchema = z.object({
  body: z
    .object({
      minWeight: z.number().min(0),
      maxWeight: z.number().min(0).nullable().optional(),
      price: z.number().int().min(0),
      isActive: z.boolean().optional(),
    })
    .refine(
      (v) => v.maxWeight == null || v.maxWeight > v.minWeight,
      { message: "maxWeight must be greater than minWeight", path: ["maxWeight"] },
    ),
});

export const updateWeightRuleSchema = z.object({
  body: z
    .object({
      minWeight: z.number().min(0).optional(),
      maxWeight: z.number().min(0).nullable().optional(),
      price: z.number().int().min(0).optional(),
      isActive: z.boolean().optional(),
    })
    
    .refine(
      (v) => v.maxWeight == null || v.minWeight == null || v.maxWeight > v.minWeight,
      { message: "maxWeight must be greater than minWeight", path: ["maxWeight"] },
    ),
});

export const weightRuleIdSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
});