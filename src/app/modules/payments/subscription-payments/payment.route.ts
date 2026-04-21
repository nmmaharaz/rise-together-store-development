import express from "express";

import { authenticate, authorize } from "../../../middlewares/auth";
import { SubcriptionPaymentController } from "./payment.controller";
import validateRequest from "../../../middlewares/validateRequest";
import { createPaymentSchema } from "./payment.validation";

const router = express.Router();

//  checkout routes must be authenticated
router.post(
  "/ssl/checkout",
  authenticate,
  validateRequest(createPaymentSchema),
  SubcriptionPaymentController.createSSLPayment,
);

router.post(
  "/bkash/checkout",
  authenticate,
  validateRequest(createPaymentSchema),
  SubcriptionPaymentController.createBkashPayment,
);

//  gateway callback routes public
router.post("/ssl/success", SubcriptionPaymentController.sslPaymentSuccess);
router.post("/ssl/fail", SubcriptionPaymentController.sslFailController);
router.post("/ssl/cancel", SubcriptionPaymentController.sslCancelController);

router.get("/bkash/execute", SubcriptionPaymentController.executeBkashPayment);

// admin-only hole authenticate + authorize("ADMIN") dao
router.get("/", SubcriptionPaymentController.getAllPayments);

export const SubscriptionPaymentRouter = router;
