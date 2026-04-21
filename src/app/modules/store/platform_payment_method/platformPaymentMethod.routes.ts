import express from "express";
import validateRequest from "../../../middlewares/validateRequest";
import {
  createPaymentMethodSchema,
  togglePaymentMethodSchema,
  paymentMethodIdParamSchema,
} from "./platformPaymentMethod.validation";
import { PlatformPaymentMethodController } from "./platformPaymentMethod.controller";
import { authenticate, authorize } from "../../../middlewares/auth";

const router = express.Router();

router.use(authenticate);

/* Admin */
router.post(
  "/",
  validateRequest(createPaymentMethodSchema),
  PlatformPaymentMethodController.createPaymentMethod,
);
router.get("/", PlatformPaymentMethodController.getAllPaymentMethods);
router.patch(
  "/:id",
  validateRequest(togglePaymentMethodSchema),
  PlatformPaymentMethodController.togglePaymentMethod,
);
router.delete(
  "/:id",
  validateRequest(paymentMethodIdParamSchema),
  PlatformPaymentMethodController.deletePaymentMethod,
);

/* Vendor */
router.get("/active", PlatformPaymentMethodController.getActivePaymentMethods);

export const PlatformPaymentMethodRoutes = router;
