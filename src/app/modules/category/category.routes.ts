import { Router } from "express";
import { categoryController } from "./category.controller";
import validateRequest from "../../middlewares/validateRequest";
import { CategoryValidation } from "./category.validation";
import { upload } from "../../../utils/cloudinary";
import { parseData } from "../../middlewares/parseData";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

// ===============================
// 🔓 PUBLIC ROUTES
// ===============================

router.get("/", authenticate, categoryController.getAllCategories);

// ❗ dynamic route LAST in public
router.get("/:id", categoryController.getCategoryById);

// ===============================
// 🔐 PROTECTED ROUTES
// ===============================

// router.use(authenticate, authorize("CATEGORY"));
router.use(authenticate);

router.get("/trash", categoryController.getTrashedCategories);

// ===============================
// CREATE
// ===============================
router.post(
  "/",
  upload.single("image"),
  parseData,
  validateRequest(CategoryValidation.createCategoryZodSchema),
  categoryController.createCategory,
);

// ===============================
// UPDATE
// ===============================
router.patch(
  "/:id",
  upload.single("image"),
  parseData,
  validateRequest(CategoryValidation.updateCategoryZodSchema),
  categoryController.updateCategory,
);

// ===============================
// STATUS + RESTORE
// ===============================
router.patch("/:id/status", categoryController.updateCategoryStatus);
router.patch("/restore/:id", categoryController.restoreCategory);

// ===============================
// DELETE
// ===============================
router.delete("/soft/:id", categoryController.softDeleteCategory);
router.delete("/:id", categoryController.deleteCategory);

export const categoryRoutes = router;
