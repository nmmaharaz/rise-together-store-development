import express from "express";
import { CouponController } from "./coupon.controller";
import validateRequest from "../../middlewares/validateRequest";
import { CouponValidation } from "./coupon.validation";

import { authenticate, authorize } from "../../middlewares/auth";

const router = express.Router();





router.get("/", CouponController.getAllCoupons);

router.get(
  "/:id",
  validateRequest(CouponValidation.couponIdSchema),
  CouponController.getSingleCoupon
);


router.use(authenticate, authorize("Coupon"));

router.post(
  "/check",
  validateRequest(CouponValidation.validateCouponSchema),
  CouponController.checkCoupon
);

router.post(
  "/",
  validateRequest(CouponValidation.createCouponSchema),
  CouponController.createCoupon
);
router.put(
  "/:id",
  validateRequest(CouponValidation.couponIdSchema), // Validates the ID
  validateRequest(CouponValidation.updateCouponSchema), // Validates the Body
  CouponController.updateCoupon
);

router.delete(
  "/:id",
  validateRequest(CouponValidation.couponIdSchema),
  CouponController.deleteCoupon
);

export const couponRoutes = router;