import express from "express";
import validateRequest from "../../../middlewares/validateRequest";
import { authenticate, authorize } from "../../../middlewares/auth";
import {
  createStoreGatewayCredentialSchema,
  updateStoreGatewayCredentialSchema
} from "./storeGatewayCredential.validation";
import { StoreGatewayCredentialController } from "./storeGatewayCredential.controller";

const router = express.Router();

router.use(authenticate);

router.post(
  "/",
  validateRequest(createStoreGatewayCredentialSchema),
  StoreGatewayCredentialController.createCredential
);

router.patch(
  "/:id",
  validateRequest(updateStoreGatewayCredentialSchema),
  StoreGatewayCredentialController.updateCredential
);

router.get("/:storeId", StoreGatewayCredentialController.getStoreCredentials);

router.delete("/:id", StoreGatewayCredentialController.deleteCredential);

export const StoreGatewayCredentialRoutes = router;