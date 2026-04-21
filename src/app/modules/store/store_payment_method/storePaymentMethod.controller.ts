import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import { StorePaymentMethodService } from "./storePaymentMethod.service";
import httpStatus from "http-status";

const createStorePaymentMethod = catchAsync(
  async (req: Request, res: Response) => {
    const result = await StorePaymentMethodService.createStorePaymentMethod(
      req.body,
    );
    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Payment method added to store successfully",
      data: result,
    });
  },
);

const toggleStorePaymentMethod = catchAsync(
  async (req: Request, res: Response) => {
    const { id } = req.params;
    const result = await StorePaymentMethodService.toggleStorePaymentMethod(
      id as string,
      req.body,
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Store payment method updated successfully",
      data: result,
    });
  },
);

const getStorePaymentMethods = catchAsync(
  async (req: Request, res: Response) => {
    const { storeId } = req.params;
    const result = await StorePaymentMethodService.getStorePaymentMethods(
      storeId as string,
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Store payment methods retrieved successfully",
      data: result,
    });
  },
);

const deleteStorePaymentMethod = catchAsync(
  async (req: Request, res: Response) => {
    const { id } = req.params;
    const result = await StorePaymentMethodService.deleteStorePaymentMethod(
      id as string,
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Store payment method deleted successfully",
      data: result,
    });
  },
);

const syncStorePaymentMethods = catchAsync(
  async (req: Request, res: Response) => {
    const { storeId } = req.params;

    const result =
      await StorePaymentMethodService.syncAndGetStorePaymentMethods(
        storeId as string,
      );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Store payment methods synced successfully",
      data: result,
    });
  },
);

export const StorePaymentMethodController = {
  createStorePaymentMethod,
  toggleStorePaymentMethod,
  getStorePaymentMethods,
  deleteStorePaymentMethod,
  syncStorePaymentMethods,
};
