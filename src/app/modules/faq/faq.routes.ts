import express from "express";
import * as faqController from "./faq.controller";
import { createFaqSchema, updateFaqSchema } from "./faq.validation";
import validateRequest from "../../middlewares/validateRequest";

const router = express.Router();

/**
 * ADMIN ROUTES
 */
router.post("/", validateRequest(createFaqSchema), faqController.createFaq);

router.get("/", faqController.getAllFaqs);

router.get("/:id", faqController.getSingleFaq);

router.patch("/:id", validateRequest(updateFaqSchema), faqController.updateFaq);

router.delete("/:id", faqController.deleteFaq);

/**
 * PUBLIC ROUTE
 */
router.get("/store/:storeId", faqController.getStoreFaqs);

export const faqRouter = router;
