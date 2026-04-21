import { z } from "zod";

const settingsSchema = z.object({
  isEnabled: z.boolean().optional(),
  baseCharge: z.number().int().min(0).optional(),
  freeDeliveryMinAmount: z.number().int().min(0).nullable().optional(),
  estimatedDaysMin: z.number().int().min(0).nullable().optional(),
  estimatedDaysMax: z.number().int().min(0).nullable().optional(),
  autoAssignCourier: z.boolean().optional(),
});

const weightRuleSchema = z.object({
  id: z.string().optional(), // if present => update
  minWeight: z.number().min(0),
  maxWeight: z.number().min(0).nullable().optional(),
  price: z.number().int().min(0),
  isActive: z.boolean().optional(),
});

const zoneSchema = z.object({
  id: z.string().optional(),
  zoneName: z.string().min(2),
  cities: z.array(z.string().min(1)).min(1),
  deliveryCharge: z.number().int().min(0),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  estimatedDaysMin: z.number().int().min(0).nullable().optional(),
  estimatedDaysMax: z.number().int().min(0).nullable().optional(),
});

export const updateFullDeliveryConfigurationSchema = z.object({
  body: z.object({
    settings: settingsSchema.optional(),
    weightRules: z.array(weightRuleSchema).optional(),
    zones: z.array(zoneSchema).optional(),
    // couriers এখানে add করতে চাইলে later extend করা যাবে
  }),
});