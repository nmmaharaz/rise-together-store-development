import express from "express";
import validateRequest from "../../../middlewares/validateRequest";
import { authenticate, authorize } from "../../../middlewares/auth";
import { StorePaymentMethodController } from "./storePaymentMethod.controller";
import {
  createStorePaymentMethodSchema,
  toggleStorePaymentMethodSchema,
  storePaymentMethodIdParamSchema,
} from "./storePaymentMethod.validation";

const router = express.Router();

router.use(authenticate);
// router.use(authorize(""));

router.post(
  "/",
  validateRequest(createStorePaymentMethodSchema),
  StorePaymentMethodController.createStorePaymentMethod,
);
router.patch(
  "/:id",
  validateRequest(toggleStorePaymentMethodSchema),
  StorePaymentMethodController.toggleStorePaymentMethod,
);
router.get("/:storeId", StorePaymentMethodController.getStorePaymentMethods);
router.delete(
  "/:id",
  validateRequest(storePaymentMethodIdParamSchema),
  StorePaymentMethodController.deleteStorePaymentMethod,
);
router.get(
  "/sync/:storeId",
  StorePaymentMethodController.syncStorePaymentMethods
);

export const StorePaymentMethodRoutes = router;
