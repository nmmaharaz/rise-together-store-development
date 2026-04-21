import { Router } from "express";
import { ShipmentController } from "./shipment.controller";
import { ShipmentWebhookController } from "./shipment-webhook.controller";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

// PUBLIC routes
router.get("/track/:trackingCode", ShipmentController.trackShipment);
router.post("/webhooks/pathao", ShipmentWebhookController.pathaoWebhook);
router.post("/webhooks/redx", ShipmentWebhookController.redxWebhook);

// AUTHENTICATED routes
router.use(authenticate, authorize("shipment"));

// Pathao helper routes
router.get("/pathao/cities", ShipmentController.getPathaoCities);
router.get("/pathao/zones/:cityId", ShipmentController.getPathaoZones);
router.get("/pathao/areas/:zoneId", ShipmentController.getPathaoAreas);
router.post("/pathao/price-plan", ShipmentController.getPathaoPricePlan);

// Shipment routes
router.post("/:shipmentId/request-pickup", ShipmentController.requestPickup);
router.get("/:shipmentId", ShipmentController.getShipment);
router.get("/", ShipmentController.getStoreShipments);

// sandbox/test
router.post("/test/create-pathao-store", ShipmentController.createPathaoStore);

// Manual status update
router.patch("/:shipmentId/status", ShipmentWebhookController.manualUpdate);

export const ShipmentRoutes = router;