import express from "express";

import { TrustBadgeController } from "./trustBadges.controller";
import { createTrustBadgeValidation, updateTrustBadgeValidation } from "./trustBadges.validation";
import validateRequest from "../../../middlewares/validateRequest";

const router = express.Router();

router.post(
  "/:storeId",
  validateRequest(createTrustBadgeValidation),
  TrustBadgeController.createTrustBadge
);

router.get("/:storeId", TrustBadgeController.getTrustBadgesByStore);

router.patch(
  "/:id",
  validateRequest(updateTrustBadgeValidation),
  TrustBadgeController.updateTrustBadge
);

router.delete("/:id", TrustBadgeController.deleteTrustBadge);

export const TrustBadgeRoutes = router;