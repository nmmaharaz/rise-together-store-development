import express from "express";
import { SocialAccountController } from "./socialAccount.controller";
import validateRequest from "../../middlewares/validateRequest";
import {
  createSocialAccountSchema,
  socialAccountIdSchema,
  updateSocialAccountSchema,
} from "./socialAccount.validation";

const router = express.Router();

router.post(
  "/",
  validateRequest(createSocialAccountSchema),
  SocialAccountController.createSocialAccount,
);

router.get("/store", SocialAccountController.getStoreSocialAccounts);
router.get("/store/active", SocialAccountController.getActiveSocialAccounts);

router.get(
  "/:id",
  validateRequest(socialAccountIdSchema),
  SocialAccountController.getSingleSocialAccount,
);

router.patch(
  "/:id",
  validateRequest(updateSocialAccountSchema),
  SocialAccountController.updateSocialAccount,
);

router.delete(
  "/:id",
  validateRequest(socialAccountIdSchema),
  SocialAccountController.deleteSocialAccount,
);

router.patch(
  "/toggle/:id",
  validateRequest(socialAccountIdSchema),
  SocialAccountController.toggleSocialAccountStatus,
);

export const SocialAccountRoutes = router;
