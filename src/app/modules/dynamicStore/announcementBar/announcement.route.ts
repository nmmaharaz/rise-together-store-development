import { Router } from "express";
import { announcementValidation } from "./announcement.validation";
import { announcementBarController } from "./announcement.controller";
import validateRequest from "../../../middlewares/validateRequest";


const router = Router();

router.post(
  "/:storeId",
  validateRequest(announcementValidation.createAnnouncementSchema),
  announcementBarController.createAnnouncementBar
);

router.get("/:storeId", announcementBarController.getAnnouncementByStore);

router.patch(
  "/:storeId",
  validateRequest(announcementValidation.updateAnnouncementSchema),
  announcementBarController.updateAnnouncement
);

router.delete("/:storeId", announcementBarController.deleteAnnouncement);

export const AnnouncementBarRoutes = router;