import { Router } from "express";
import { subscriptionPlanController } from "./subscriptionPlan.controller";
import { authenticate, authorize } from "../../middlewares/auth";



const router = Router();

router.use(authenticate)
router.use(authorize("subscription-plan"));

router.post("/", subscriptionPlanController.createPlan);
router.get("/",subscriptionPlanController.getSubscriptionPlans);
router.patch("/:id", subscriptionPlanController.updateSubscriptionPlan);
router.delete("/:id", subscriptionPlanController.deleteSubscriptionPlan);

export const SubscriptionRouter = router;