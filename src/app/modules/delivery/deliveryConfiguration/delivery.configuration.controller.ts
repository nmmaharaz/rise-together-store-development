import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import httpStatus from "http-status";
import { DeliveryConfigurationService } from "./delivery.configuration.service";

const getFullDeliveryConfiguration = catchAsync(async (_req: Request, res: Response) => {
  const data = await DeliveryConfigurationService.getFullConfiguration();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Full delivery configuration fetched",
    data,
  });
});

const updateFullDeliveryConfiguration = catchAsync(async (req: Request, res: Response) => {
  const data = await DeliveryConfigurationService.updateFullConfiguration(req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Full delivery configuration updated",
    data,
  });
});

export const DeliveryConfigurationController = {
  getFullDeliveryConfiguration,
  updateFullDeliveryConfiguration,
};