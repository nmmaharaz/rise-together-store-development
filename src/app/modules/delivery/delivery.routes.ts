import express from "express";
import validateRequest from "../../middlewares/validateRequest";
import { authenticate } from "../../middlewares/auth";



import { DeliveryZoneController } from "./deliveryZone/delivery.zone.controller";
import {
  createDeliveryZoneSchema,
  updateDeliveryZoneSchema,
  updateZoneStatusSchema,
  deliveryZoneIdSchema,
} from "./deliveryZone/delivery.zone.validation";

import { DeliveryConfigurationController } from "./deliveryConfiguration/delivery.configuration.controller";
import { updateFullDeliveryConfigurationSchema } from "./deliveryConfiguration/delivery.configuration.validation";
import { DeliverySettingsController } from "./deliverySettings/delivery.settings.contrller";
import { updateDeliverySettingsSchema } from "./deliverySettings/delivery.settings.validation";
import { WeightRuleController } from "./deliveryWeightRule/weight.rule.controller";
import { createWeightRuleSchema, updateWeightRuleSchema, weightRuleIdSchema } from "./deliveryWeightRule/weight.rule.validation";

const router = express.Router();

//  Delivery Settings
router.get("/delivery-settings", authenticate, DeliverySettingsController.getDeliverySettings);
router.patch(
  "/delivery-settings",
//   authenticate,
  validateRequest(updateDeliverySettingsSchema),
  DeliverySettingsController.updateDeliverySettings,
);

// ⚖ Weight Rules
router.get("/weight-rules", authenticate, WeightRuleController.getAllWeightRules);
router.post(
  "/weight-rules",
//   authenticate,
  validateRequest(createWeightRuleSchema),
  WeightRuleController.createWeightRule,
);
router.patch(
  "/weight-rules/:id",
//   authenticate,
  validateRequest(weightRuleIdSchema),
  validateRequest(updateWeightRuleSchema),
  WeightRuleController.updateWeightRule,
);
router.delete(
  "/weight-rules/:id",
//   authenticate,
  validateRequest(weightRuleIdSchema),
  WeightRuleController.deleteWeightRule,
);
router.post("/bulk-generate", WeightRuleController.generateBulkWeightRules);

//  Delivery Zones

router.get("/delivery-zones", authenticate, DeliveryZoneController.getAllDeliveryZones);
router.post(
  "/delivery-zones",
//   authenticate,
  validateRequest(createDeliveryZoneSchema),
  DeliveryZoneController.createDeliveryZone,
);
router.patch(
  "/delivery-zones/:id",
//   authenticate,
  validateRequest(deliveryZoneIdSchema),
  validateRequest(updateDeliveryZoneSchema),
  DeliveryZoneController.updateDeliveryZone,
);
router.patch(
  "/delivery-zones/:id/status",
//   authenticate,
  validateRequest(deliveryZoneIdSchema),
  validateRequest(updateZoneStatusSchema),
  DeliveryZoneController.updateDeliveryZoneStatus,
);
router.delete(
  "/delivery-zones/:id",
//   authenticate,
  validateRequest(deliveryZoneIdSchema),
  DeliveryZoneController.deleteDeliveryZone,
);

//  Full Configuration
router.get(
  "/delivery/configuration",
//   authenticate,
  DeliveryConfigurationController.getFullDeliveryConfiguration,
);

router.put(
  "/delivery/configuration",
//   authenticate,
  validateRequest(updateFullDeliveryConfigurationSchema),
  DeliveryConfigurationController.updateFullDeliveryConfiguration,
);

export const DeliveryRoutes = router;