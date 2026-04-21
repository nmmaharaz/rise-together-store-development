import { Router } from "express";
import { CourierController } from "./courier.controller";
import validateRequest from "../../middlewares/validateRequest";
import {
  courierIdParamSchema,
  createCourierSchema,
  updateCourierSchema,
} from "./courier.validation";
// import { isSuperAdmin } from "../../middlewares/isSuperAdmin"; // Your admin middleware

const router = Router();

/**
 * Get all couriers
 */
router.get(
  "/",
  // isSuperAdmin, // Uncomment when ready
  CourierController.getAll,
);

/**
 * Get single courier
 */
router.get(
  "/:id",
  // isSuperAdmin,
  validateRequest(courierIdParamSchema),
  CourierController.getOne,
);

/**
 * Create new courier
 */
router.post(
  "/",
  // isSuperAdmin,
  validateRequest(createCourierSchema),
  CourierController.create,
);

/**
 * Update courier
 */
router.patch(
  "/:id",
  // isSuperAdmin,
  validateRequest(courierIdParamSchema),
  validateRequest(updateCourierSchema),
  CourierController.update,
);

/**
 * Delete courier (deactivate)
 */
router.delete(
  "/:id",
  // isSuperAdmin,
  validateRequest(courierIdParamSchema),
  CourierController.delete,
);

/**
 * Toggle courier active status
 */
router.patch(
  "/:id/toggle-status",
  // isSuperAdmin,
  validateRequest(courierIdParamSchema),
  CourierController.toggleStatus,
);

export const CourierRoutes = router;
