import express from "express";
import { FlashSaleController } from "./flashSale.controller";
import validateRequest from "../../middlewares/validateRequest";
import { FlashSaleValidation } from "./flashSale.validation"; 

const router = express.Router();

// --- Public Routes ---
router.get("/active", FlashSaleController.getActiveFlashSale);

// --- Admin / Protected Routes ---
router.get("/all", FlashSaleController.getAllFlashSales);

router.post(
  "/create",
  validateRequest(FlashSaleValidation.createFlashSaleZodSchema),
  FlashSaleController.createFlashSale
);

router.post(
  "/add-product",
  validateRequest(FlashSaleValidation.addProductToFlashSaleZodSchema), 
  FlashSaleController.addProduct
);

router.patch(
  "/update/:id",
  validateRequest(FlashSaleValidation.updateFlashSaleZodSchema), 
  FlashSaleController.updateFlashSale
);

router.patch(
  "/toggle-status/:id",
  FlashSaleController.toggleStatus
);

router.delete("/delete/:id", FlashSaleController.deleteFlashSale);
router.delete("/remove-product/:id", FlashSaleController.removeProduct);

export const FlashSaleRoutes = router;