import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import httpStatus from "http-status";
import { DeliverySettingsService } from "./delivery.settings.service";

const getDeliverySettings = catchAsync(async (_req: Request, res: Response) => {
  const data = await DeliverySettingsService.getSettings();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Delivery settings fetched",
    data,
  });
});

const updateDeliverySettings = catchAsync(async (req: Request, res: Response) => {
  const data = await DeliverySettingsService.updateSettings(req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Delivery settings updated",
    data,
  });
});

export const DeliverySettingsController = {
  getDeliverySettings,
  updateDeliverySettings,
};