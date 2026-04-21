import { Router } from "express";
import { navigationController } from "./navigation.controller";

import { createNavigationValidation, updateNavigationValidation } from "./navigation.validation";
import validateRequest from "../../../middlewares/validateRequest";

const router = Router();

router.post(
  "/:storeId",
  validateRequest(createNavigationValidation),
  navigationController.createNavigation
);

router.get("/:storeId", navigationController.getNavigationByStore);

router.patch("/:storeId", validateRequest(updateNavigationValidation), navigationController.updateNavigation);
router.delete("/:storeId", navigationController.deleteNavigation);

export const NavigationRoutes = router;