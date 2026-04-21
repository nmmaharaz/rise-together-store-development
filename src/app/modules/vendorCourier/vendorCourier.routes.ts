import { Router } from "express";

import validateRequest from "../../middlewares/validateRequest";
import {
  storeIdParamSchema,
  addVendorCourierSchema,
  //vendorCourierIdParamSchema,
  updateVendorCourierSchema,
} from "./vendorCourier.validation";
import { VendorCourierController } from "./vendorCourier.controller";
import { authenticate } from "../../middlewares/auth";

const router = Router();

/**
 * Get all couriers for a store
 */
router.get(
  "/couriers",
  authenticate,
  // validateRequest(storeIdParamSchema),
  VendorCourierController.getAll,
);

/**
 * Add courier credentials
 */
router.post(
  "/couriers",
  authenticate,
  validateRequest(addVendorCourierSchema),
  VendorCourierController.add,
);

/**
 * Update courier credentials
 */
router.patch(
  "/:storeId/couriers/:id",
  authenticate,
  validateRequest(updateVendorCourierSchema),
  VendorCourierController.update,
);

/**
 * Delete courier
 */
router.delete(
  "/:storeId/couriers/:id",
  authenticate,
  VendorCourierController.delete,
);

export const VendorCourierRoutes = router;
