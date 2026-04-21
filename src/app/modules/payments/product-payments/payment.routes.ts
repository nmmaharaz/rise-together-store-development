import express from "express";

import { authenticate, authorize } from "../../../middlewares/auth";
import { ProductPaymentController } from "./payment.controller";
import { createProductPaymentSchema } from "./payment.validation";
import validateRequest from "../../../middlewares/validateRequest";

const router = express.Router();

//  checkout routes must be authenticated
router.post(
  "/ssl/checkout",
  authenticate,
  validateRequest(createProductPaymentSchema),
  ProductPaymentController.createSSLSession,
);
router.post(
  "/bkash/checkout",
  authenticate,
  validateRequest(createProductPaymentSchema),
  ProductPaymentController.createBkashPayment,
);

//  gateway callback routes public thakbe (SSL/bKash will hit these)
router.post("/ssl/success", ProductPaymentController.sslSuccess);
router.post("/ssl/fail", ProductPaymentController.sslFail);
router.post("/ssl/cancel", ProductPaymentController.sslCancel);

router.get("/bkash/execute", ProductPaymentController.executeBkashPayment);

export const ProductPaymentRoutes = router;
