import { z } from "zod";

export const updateDeliverySettingsSchema = z.object({
  body: z.object({
    isEnabled: z.boolean().optional(),
    baseCharge: z.number().int().min(0).optional(),
    freeDeliveryMinAmount: z.number().int().min(0).nullable().optional(),
    estimatedDaysMin: z.number().int().min(0).nullable().optional(),
    estimatedDaysMax: z.number().int().min(0).nullable().optional(),
    autoAssignCourier: z.boolean().optional(),
  }),
});
