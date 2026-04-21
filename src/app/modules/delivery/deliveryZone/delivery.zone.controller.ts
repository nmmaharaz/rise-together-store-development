import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import httpStatus from "http-status";
import { DeliveryZoneService } from "./delivery.zone.service";
import { getParamId } from "../../../../utils/getParamId";

const getAllDeliveryZones = catchAsync(async (_req: Request, res: Response) => {
  const data = await DeliveryZoneService.getAll();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Delivery zones fetched",
    data,
  });
});

const createDeliveryZone = catchAsync(async (req: Request, res: Response) => {
  const data = await DeliveryZoneService.create(req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Delivery zone created",
    data,
  });
});

const updateDeliveryZone = catchAsync(async (req: Request, res: Response) => {
      const id = getParamId(req.params.id);
  const data = await DeliveryZoneService.update(id, req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Delivery zone updated",
    data,
  });
});

const updateDeliveryZoneStatus = catchAsync(async (req: Request, res: Response) => {
      const id = getParamId(req.params.id);
  const data = await DeliveryZoneService.updateStatus(id, req.body.status);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Delivery zone status updated",
    data,
  });
});

const deleteDeliveryZone = catchAsync(async (req: Request, res: Response) => {
    const id = getParamId(req.params.id);
  const data = await DeliveryZoneService.remove(id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Delivery zone deleted",
    data,
  });
});

export const DeliveryZoneController = {
  getAllDeliveryZones,
  createDeliveryZone,
  updateDeliveryZone,
  updateDeliveryZoneStatus,
  deleteDeliveryZone,
};