// webCategory.routes.ts

import express from "express";
import { WebCategoryController } from "./webCategory.controller";
import { authenticate, authorize } from "../../middlewares/auth";

const router = express.Router();
router.use(authenticate);

router.post("/", WebCategoryController.createWebCategory);

router.get("/", WebCategoryController.getAllWebCategories);

router.get("/:slug", WebCategoryController.getSingleWebCategory);

router.patch("/:id", WebCategoryController.updateWebCategoryById);

router.delete("/:id", WebCategoryController.deleteWebCategoryById);

export const WebCategoryRoutes = router;
