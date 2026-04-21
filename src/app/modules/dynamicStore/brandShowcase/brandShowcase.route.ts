import express from "express";

import { createBrandValidation, updateBrandValidation } from "./brandShowcase.validation";
import { BrandController } from "./brandShowcase.controller";
import validateRequest from "../../../middlewares/validateRequest";

const router = express.Router();

router.post(
  "/:storeId",
  validateRequest(createBrandValidation),
  BrandController.createBrand
);

router.get("/:storeId", BrandController.getBrandsByStore);

router.patch(
  "/:id",
  validateRequest(updateBrandValidation),
  BrandController.updateBrand
);

router.delete("/:id", BrandController.deleteBrand);

export const BrandRoutes = router;