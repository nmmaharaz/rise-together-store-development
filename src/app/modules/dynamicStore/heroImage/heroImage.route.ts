import { Router } from "express";
import { heroImageController } from "./heroImage.controller";
import validateRequest from "../../../middlewares/validateRequest";
import { createHeroImageValidation, updateHeroImageValidation } from "./heroImage.validation";



const router = Router();


router.post("/:storeId",validateRequest(createHeroImageValidation),heroImageController.createHeroImage);
router.get("/:storeId",heroImageController.getHeroByStore);
router.patch("/:storeId",validateRequest(updateHeroImageValidation), heroImageController.updateHero);
router.delete("/:storeId", heroImageController.deleteHero);

export const HeroImageRoutes = router;