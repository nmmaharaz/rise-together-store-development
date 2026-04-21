import { Router } from "express";
import { authenticate } from "../../middlewares/auth";
import { DomianController } from "./domain.controller";
import validateRequest from "../../middlewares/validateRequest";
import { addDomainZodSchema, createDnsRecordZodSchema } from "./domain.validation";

const router = Router();

router.post("/dns", authenticate, validateRequest(createDnsRecordZodSchema), DomianController.createDnsRecord)
router.get("/dns", authenticate, DomianController.getDnsRecord)
router.get("/", authenticate, DomianController.getCustomDomain)
router.post("/", authenticate, validateRequest(addDomainZodSchema), DomianController.addDomain)
// router.get("/custom", authenticate, DomianController.getCustomDomain)
router.get("/getip", DomianController.getIpAddress)


export const DomainRoutes = router;