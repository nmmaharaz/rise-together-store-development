import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import httpStatus from "http-status";
import { StoreGatewayCredentialService } from "./storeGatewayCredential.service";

const createCredential = catchAsync(async (req: Request, res: Response) => {
  const result = await StoreGatewayCredentialService.createCredential(req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Gateway credential saved successfully",
    data: result
  });
});

const updateCredential = catchAsync(async (req: Request, res: Response) => {
  const result = await StoreGatewayCredentialService.updateCredential(
    req.params.id as string,
    req.body
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Gateway credential updated successfully",
    data: result
  });
});

const getStoreCredentials = catchAsync(async (req: Request, res: Response) => {
  const result =
    await StoreGatewayCredentialService.getStoreCredentials(req.params.storeId as string);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Store credentials retrieved successfully",
    data: result
  });
});

const deleteCredential = catchAsync(async (req: Request, res: Response) => {
  const result = await StoreGatewayCredentialService.deleteCredential(
    req.params.id as string
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Credential deleted successfully",
    data: result
  });
});

export const StoreGatewayCredentialController = {
  createCredential,
  updateCredential,
  getStoreCredentials,
  deleteCredential
};