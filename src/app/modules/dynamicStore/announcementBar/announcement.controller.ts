import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import { announcementBarService } from "./announcement.service";


const createAnnouncementBar = catchAsync(
  async (req: Request, res: Response) => {
    const { storeId } = req.params as { storeId: string };
    const payload = req.body;

    const result = await announcementBarService.createAnnouncementBar(
      storeId,
      payload
    );

    res.status(201).json({
      success: true,
      message: "Announcement bar created successfully",
      data: result,
    });
  }
);

const getAnnouncementByStore = catchAsync(
  async (req: Request, res: Response) => {
    const { storeId } = req.params as { storeId: string };

    const result =
      await announcementBarService.getAnnouncementByStore(storeId);

    res.status(200).json({
      success: true,
      message: "Announcement bar fetched successfully",
      data: result,
    });
  }
);

const updateAnnouncement = catchAsync(
  async (req: Request, res: Response) => {
    const { storeId } = req.params as { storeId: string };
    const payload = req.body;

    const result = await announcementBarService.updateAnnouncement(
      storeId,
      payload
    );

    res.status(200).json({
      success: true,
      message: "Announcement bar updated successfully",
      data: result,
    });
  }
);

const deleteAnnouncement = catchAsync(
  async (req: Request, res: Response) => {
    const { storeId } = req.params as { storeId: string };

    const result =
      await announcementBarService.deleteAnnouncement(storeId);

    res.status(200).json({
      success: true,
      message: "Announcement bar deleted successfully",
      data: result,
    });
  }
);

export const announcementBarController = {
  createAnnouncementBar,
  getAnnouncementByStore,
  updateAnnouncement,
  deleteAnnouncement,
};