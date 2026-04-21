// webCategory.controller.ts

import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import { WebCategoryService } from "./webCategory.service";

// Create
const createWebCategory = catchAsync(async (req: Request, res: Response) => {
  const result = await WebCategoryService.createWebCategory(req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Web category created successfully",
    data: result,
  });
});

// Get All
const getAllWebCategories = catchAsync(async (_req: Request, res: Response) => {
  const result = await WebCategoryService.getAllWebCategories();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Web categories retrieved successfully",
    data: result,
  });
});

// Get Single (by slug)
const getSingleWebCategory = catchAsync(async (req: Request, res: Response) => {
  const slug = req.params.slug as string;

  const result = await WebCategoryService.getSingleWebCategory(slug);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Web category retrieved successfully",
    data: result,
  });
});

// Update (by id)
const updateWebCategoryById = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const result = await WebCategoryService.updateWebCategoryById(id, req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Web category updated successfully",
    data: result,
  });
});

// Delete (by id)
const deleteWebCategoryById = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;

  await WebCategoryService.deleteWebCategoryById(id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Web category deleted successfully",
    data: null,
  });
});

export const WebCategoryController = {
  createWebCategory,
  getAllWebCategories,
  getSingleWebCategory,
  updateWebCategoryById,
  deleteWebCategoryById,
};
