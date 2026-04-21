import express from "express";
import validateRequest from "../../../middlewares/validateRequest";
import { StoreController } from "./store.controller";
import {
  createStoreSchema,
  updateStoreSchema,
  storeIdSchema,
  storeSlugSchema,
} from "./store.validation";
import { authenticate, authorize } from "../../../middlewares/auth";
import { upload } from "../../../../utils/cloudinary";
import { parseData } from "../../../middlewares/parseData";

const router = express.Router();

router.get("/", StoreController.getAllStores);

router.get("/me", authenticate, StoreController.getMyStore);
router.get("/:slug",validateRequest(storeSlugSchema), StoreController.getSingleStoreBySlug,);
// Protected Routes
router.use(authenticate);
router.get("/me", StoreController.getMyStore);

router.post("/",upload.single("image"),   parseData, validateRequest(createStoreSchema),StoreController.createStore,);

router.patch("/:id",upload.single("image"),parseData,validateRequest(updateStoreSchema),StoreController.updateStore,);
router.delete(
  "/hard/:id",
  validateRequest(storeIdSchema),
  StoreController.hardDeleteStore,
);

router.patch(
  "/:id",
  validateRequest(updateStoreSchema),
  StoreController.updateStore,
);
router.delete(
  "/:id",
  validateRequest(storeIdSchema),
  StoreController.softDeleteStore,
);

export const StoreRoutes = router;
