import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import httpStatus from "http-status";
import { PlatformPaymentMethodService } from "./platformPaymentMethod.service";

const createPaymentMethod = catchAsync(async (req: Request, res: Response) => {
  const result = await PlatformPaymentMethodService.createPaymentMethod(
    req.body,
  );

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Payment method created successfully",
    data: result,
  });
});

const getAllPaymentMethods = catchAsync(async (_req: Request, res: Response) => {
  const result =
    await PlatformPaymentMethodService.getAllPaymentMethods();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payment methods retrieved successfully",
    data: result,
  });
});

const getActivePaymentMethods = catchAsync(async (_req: Request, res: Response) => {
  const result =
    await PlatformPaymentMethodService.getActivePaymentMethods();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Active payment methods retrieved successfully",
    data: result,
  });
});

const togglePaymentMethod = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { isActive } = req.body;

  const result =
    await PlatformPaymentMethodService.togglePaymentMethod(
      id as string,
      isActive,
    );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payment method updated successfully",
    data: result,
  });
});

const deletePaymentMethod = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result =
    await PlatformPaymentMethodService.deletePaymentMethod(id as string);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payment method deleted successfully",
    data: result,
  });
});

export const PlatformPaymentMethodController = {
  createPaymentMethod,
  getAllPaymentMethods,
  getActivePaymentMethods,
  togglePaymentMethod,
  deletePaymentMethod,
};