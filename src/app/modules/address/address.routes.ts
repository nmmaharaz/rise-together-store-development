// src/app/modules/address/address.routes.ts
import { Router } from "express";
import * as AddressController from "./address.controller";
import { createAddressSchema, updateAddressSchema } from "./address.validation";
import { authenticate } from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";

const router = Router();
router.use(authenticate);

router.get("/",              AddressController.getMyAddresses);
router.post("/",             validateRequest(createAddressSchema), AddressController.createAddress);
router.get("/:id",           AddressController.getAddressById);
router.patch("/:id",         validateRequest(updateAddressSchema), AddressController.updateAddress);
router.delete("/:id",        AddressController.deleteAddress);
router.patch("/:id/default", AddressController.setDefaultAddress);

export const addressRoute = router;