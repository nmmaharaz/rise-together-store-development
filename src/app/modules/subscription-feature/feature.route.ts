import { Router } from "express";
import { subscriptionFeatureController } from "./feature.controller";




const router = Router();

// add feature
router.post("/",subscriptionFeatureController.createFeature);

// update feature
router.put("/:id",subscriptionFeatureController.updateFeature);

// delete feature
router.delete("/:id",subscriptionFeatureController.deleteFeature);


export const FeatureRouter = router;
