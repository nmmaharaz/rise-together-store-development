import { z } from "zod";

export const createDeliveryZoneSchema = z.object({
  body: z.object({
    zoneName: z.string().min(2),
    cities: z.array(z.string().min(1)).min(1),
    deliveryCharge: z.number().int().min(0),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    estimatedDaysMin: z.number().int().min(0).nullable().optional(),
    estimatedDaysMax: z.number().int().min(0).nullable().optional(),
  }),
});

export const updateDeliveryZoneSchema = z.object({
  body: z.object({
    zoneName: z.string().min(2).optional(),
    cities: z.array(z.string().min(1)).min(1).optional(),
    deliveryCharge: z.number().int().min(0).optional(),
    estimatedDaysMin: z.number().int().min(0).nullable().optional(),
    estimatedDaysMax: z.number().int().min(0).nullable().optional(),
  }),
});

export const updateZoneStatusSchema = z.object({
  body: z.object({
    status: z.enum(["ACTIVE", "INACTIVE"]),
  }),
});

export const deliveryZoneIdSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
});