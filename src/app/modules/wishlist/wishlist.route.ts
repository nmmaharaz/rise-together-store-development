import { Router } from "express";
import { wishlistController } from "./wishlist.controller";
import { authenticate } from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { WishlistValidation } from "./wishlist.validation";

const router = Router();

router.use(authenticate);

router.delete(
  "/clear",
  validateRequest(WishlistValidation.clearWishlistSchema), 
  wishlistController.clearWishlist
);

router.post(
  "/toggle",
  validateRequest(WishlistValidation.toggleWishlistSchema),
  wishlistController.toggleWishlist
);

router.get("/", wishlistController.getWishlist);
router.get("/count", wishlistController.getWishlistCount);

router.delete(
  "/:variantId",
  validateRequest(WishlistValidation.removeFromWishlistSchema),
  wishlistController.removeFromWishlist
);

export const wishlistRoutes = router;