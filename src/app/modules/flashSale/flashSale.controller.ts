import { Request, Response } from "express";
import { FlashSaleService } from "./flashSale.service";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";

const createFlashSale = catchAsync(async (req: Request, res: Response) => {
  const result = await FlashSaleService.createFlashSale(req.body);
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Flash sale event created!",
    data: result,
  });
});

const addProduct = catchAsync(async (req: Request, res: Response) => {
  const result = await FlashSaleService.addProductToFlashSale(req.body);
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Product linked to flash sale!",
    data: result,
  });
});

const getActiveFlashSale = catchAsync(async (_req: Request, res: Response) => {
  const result = await FlashSaleService.getActiveFlashSale();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: result
      ? "Active sale found"
      : "No active flash sale at the moment",
    data: result,
  });
});
const getAllFlashSales = catchAsync(async (req: Request, res: Response) => {
  const result = await FlashSaleService.getAllFlashSales(req.query);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "All flash sales retrieved successfully",
    data: result,
  });
});

const removeProduct = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await FlashSaleService.removeProduct(id);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Product removed from sale",
    data: result,
  });
});

const updateFlashSale = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await FlashSaleService.updateFlashSale(id, req.body);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Flash sale updated successfully",
    data: result,
  });
});

const toggleStatus = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await FlashSaleService.toggleStatus(id);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: `Flash sale is now ${result.isActive ? "Active" : "Inactive"}`,
    data: result,
  });
});
const deleteFlashSale = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await FlashSaleService.deleteFlashSale(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Flash sale deleted successfully",
    data: result,
  });
});

export const FlashSaleController = {
  createFlashSale,
  addProduct,
  getActiveFlashSale,
  removeProduct,
  getAllFlashSales,
  toggleStatus,
  updateFlashSale,
  deleteFlashSale,
};
