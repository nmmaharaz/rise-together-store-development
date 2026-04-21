import { Router } from "express";
import validateRequest from "../../middlewares/validateRequest";
import { MarketingController } from "./marketing.controller";
import { MarketingValidation } from "./marketing.validation";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

// feeds
router.get("/feeds/products/:storeId", MarketingController.getStoreFeed);

// seo
router.get("/seo/sitemap/:storeId", MarketingController.getStoreSitemap);

// marketing config
// router.use(authenticate, authorize("marketing"));

router
  .route("/config/:storeId")
  .get(MarketingController.getStoreMarketingConfig)
  .patch(
    validateRequest(MarketingValidation.updateMarketingSchema),
    MarketingController.updateConfig
  );



export const MarketingRoutes = router;