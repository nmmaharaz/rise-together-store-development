import { z } from "zod";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ShipmentStatusEnum = z.enum([
  "CREATED",
  "PICKUP_REQUESTED",
  "PICKED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "FAILED",
  "RETURNED",
  "CANCELLED",
]);

const shipmentAccessSchema = z.object({
  params: z.object({
    shipmentId: z.string().regex(uuidRegex, "Invalid shipment id"),
  }),
});

const trackingCodeAccessSchema = z.object({
  params: z.object({
    trackingCode: z.string().trim().min(1, "trackingCode is required"),
  }),
});

const cityIdParamSchema = z.object({
  params: z.object({
    cityId: z.coerce.number().int().positive("cityId must be a positive number"),
  }),
});

const zoneIdParamSchema = z.object({
  params: z.object({
    zoneId: z.coerce.number().int().positive("zoneId must be a positive number"),
  }),
});

const pathaoPricePlanZodSchema = z.object({
  body: z
    .object({
      shipmentId: z.string().regex(uuidRegex, "Invalid shipment id").optional(),
      itemType: z.coerce.number().int().positive().optional(),
      deliveryType: z.coerce.number().int().positive().optional(),
      itemWeightKg: z.coerce.number().positive().optional(),
      recipientCityId: z.coerce.number().int().positive().optional(),
      recipientZoneId: z.coerce.number().int().positive().optional(),
    })
    .refine(
      (data) =>
        !!data.shipmentId ||
        (!!data.itemWeightKg &&
          !!data.recipientCityId &&
          !!data.recipientZoneId),
      {
        message:
          "Either shipmentId or itemWeightKg + recipientCityId + recipientZoneId is required",
      },
    ),
});

const manualUpdateShipmentStatusZodSchema = z.object({
  params: z.object({
    shipmentId: z.string().regex(uuidRegex, "Invalid shipment id"),
  }),
  body: z.object({
    status: ShipmentStatusEnum,
    message: z.string().trim().optional(),
    rawPayload: z.any().optional(),
  }),
});

export const ShipmentValidation = {
  shipmentAccessSchema,
  trackingCodeAccessSchema,
  cityIdParamSchema,
  zoneIdParamSchema,
  pathaoPricePlanZodSchema,
  manualUpdateShipmentStatusZodSchema,
};