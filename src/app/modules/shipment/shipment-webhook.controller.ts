import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import { ShipmentWebhookService } from "./shipment-webhook.service";
import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";
import getVendorStoreId from "../../helpers/getVendorStoreId";

const pathaoWebhook = catchAsync(async (req: Request, res: Response) => {
  const payload = req.body;

  console.log("📥 Pathao webhook called with payload:", payload);

  const courier = await prisma.courier.findFirst({
    where: { code: "PATHAO" },
  });

  const log = courier
    ? await prisma.courierWebhookLog.create({
        data: {
          courierId: courier.id,
          eventType: "PATHAO_WEBHOOK",
          payload,
          isProcessed: false,
        },
      })
    : null;

  const result = await ShipmentWebhookService.handlePathaoWebhook(payload);

  if (log) {
    await prisma.courierWebhookLog.update({
      where: { id: log.id },
      data: { isProcessed: true },
    });
  }

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Webhook processed successfully",
    data: result,
  });
});

const redxWebhook = catchAsync(async (req: Request, res: Response) => {
  const payload = req.body;

  console.log("📥 RedX webhook called with payload:", payload);

  const courier = await prisma.courier.findFirst({
    where: { code: "REDX" },
  });

  const log = courier
    ? await prisma.courierWebhookLog.create({
        data: {
          courierId: courier.id,
          eventType: "REDX_WEBHOOK",
          payload,
          isProcessed: false,
        },
      })
    : null;

  const result = await ShipmentWebhookService.handleRedXWebhook(payload);

  if (log) {
    await prisma.courierWebhookLog.update({
      where: { id: log.id },
      data: { isProcessed: true },
    });
  }

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Webhook processed successfully",
    data: result,
  });
});

const manualUpdate = catchAsync(async (req: Request, res: Response) => {
  const shipmentId = req?.params?.shipmentId as string;

 const authUserId = req.user?.userId;
  if (!authUserId) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Unauthorized");
  }

  const store = await prisma.store.findFirst({
    where: { userId: authUserId, isDeleted: false },
    select: { id: true },
  });

  if (!store) {
    throw new ApiError(httpStatus.NOT_FOUND, "Store not found for this user");
  }

  const { status, notes } = req.body;

  const result = await ShipmentWebhookService.manualStatusUpdate(
    shipmentId,
    store.id,
    status,
    notes,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Shipment status updated successfully",
    data: result,
  });
});

export const ShipmentWebhookController = {
  pathaoWebhook,
  redxWebhook,
  manualUpdate,
};