import { Router } from "express";
import { productController } from "./product.controller";

import { upload } from "../../../utils/cloudinary";
import validateRequest from "../../middlewares/validateRequest";
import { ProductValidation } from "./product.validation";
import { parseData } from "../../middlewares/parseData";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

// ===============================
// ✅ PUBLIC ROUTES (ORDER MATTERS)
// ===============================

// Specific routes FIRST
router.get("/featured", productController.getFeaturedProducts);
router.get("/bestsellers", productController.getBestsellers);
router.get("/new-arrivals", productController.getNewArrivals);
router.get("/recently-viewed", productController.getRecentlyViewed);
router.get("/recommendations/:id", productController.getRecommendations);


// General routes AFTER
router.get("/", productController.getProductsByStore);
// ❗ Keep this LAST (dynamic slug)
router.get("/:slug", productController.getProductBySlug);

router.get("/:storeId/products", productController.getProductsByStore);

// ✅ Category route (FIXED)
router.get("/category/:categoryName", productController.getProductsByCategoryName);

// ===============================
// 🔐 PROTECTED ROUTES
// ===============================
router.use(authenticate, authorize("Product"));

router.post(
  "/",
  upload.any(),
  parseData,
  validateRequest(ProductValidation.createProductZodSchema),
  productController.createProduct
);

router.put(
  "/:id",
  upload.any(),
  parseData,
  validateRequest(ProductValidation.updateProductZodSchema),
  productController.updateProduct
);

router.delete("/soft/:id", productController.softDeleteProduct);
router.patch("/restore/:id", productController.restoreProduct);
router.delete("/:id", productController.deleteProduct);
router.patch("/:id/status", productController.updateProductStatus);

export const productRoutes = router;