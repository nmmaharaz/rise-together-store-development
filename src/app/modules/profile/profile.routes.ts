import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { ProfileController } from "./profile.controller";
import { upsertProfileSchema } from "./profile.validation";
import { parseData } from "../../middlewares/parseData";
import { upload } from "../../../utils/cloudinary";

const router = Router();

// শুধু authenticate
router.use(authenticate);

// GET routes (সবাই access করতে পারবে)
router.get("/me", ProfileController.getMyProfile);


// PATCH (permission লাগবে)


router.patch(
  "/",

  upload.fields([
    { name: "avatar", maxCount: 1 },
    { name: "coverPhoto", maxCount: 1 },
  ]),
  parseData,
  validateRequest(upsertProfileSchema),
  ProfileController.upsertProfile,
);

authorize("Profile");
//get and delete
router.get("/", ProfileController.getAllProfiles);
router.delete("/:id", ProfileController.deleteProfileById);

export const ProfileRouter = router;
