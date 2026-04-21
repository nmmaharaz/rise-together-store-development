import express from "express";
import * as policyController from "./policy.controller";
import { createPolicySchema, updatePolicySchema } from "./policy.validation";
import validateRequest from "../../middlewares/validateRequest";

const router = express.Router();

/**
 * PUBLIC ROUTE (IMPORTANT: put before :id)
 */
router.get("/store/:storeId/:type", policyController.getPolicyByType);

/**
 * ADMIN ROUTES
 */
router.post(
  "/",
  validateRequest(createPolicySchema),
  policyController.createPolicy,
);

router.get("/", policyController.getAllPolicies);

router.get("/:id", policyController.getSinglePolicy);

router.patch(
  "/:id",
  validateRequest(updatePolicySchema),
  policyController.updatePolicy,
);

router.delete("/:id", policyController.deletePolicy);

export const policyRoutes = router;
