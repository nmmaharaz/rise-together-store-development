import { Router } from "express";
import { testimonialController } from "./testimonials.controller";

import { createTestimonialValidation, updateTestimonialValidation } from "./testimonials.validation";
import validateRequest from "../../../middlewares/validateRequest";




const router = Router();
router.post("/:storeId",validateRequest(createTestimonialValidation),testimonialController.createTestimonial)
router.get("/:storeId",testimonialController.getTestimonials)
router.patch("/:id",validateRequest(updateTestimonialValidation),testimonialController.updateTestimonial);
router.delete("/:id",testimonialController.deleteTestimonial);
export const testimonialRouter = router;