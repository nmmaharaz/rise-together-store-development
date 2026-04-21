import { Request, Response } from "express";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import * as CategoryService from "./category.service";
import { formatCategory } from "./category.utils";
import { JwtPayload } from "jsonwebtoken";

// 1. Create Category
const createCategory = catchAsync(async (req, res) => {
  const result = await CategoryService.createCategory(req.body, req.file, req?.user?.userId);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Category created successfully",
    data: formatCategory(result),
  });
});

// 2. Get All Active Categories
const getAllCategories = catchAsync(async (req: Request, res: Response) => {
  const searchTerm = req.query.searchTerm as string;
  const storeType = req.query.storeType as string;
  const result = await CategoryService.getAllCategories(searchTerm, storeType, req?.user?.userId as string);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Categories retrieved successfully",
    data: result.map(formatCategory),
  });
});

// 3. Get Category by Id
const getCategoryById = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await CategoryService.getCategoryById(id);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Category details retrieved successfully",
    data: formatCategory(result),
  });
});

// 4. Update Category
const updateCategory = catchAsync(async (req, res) => {
  const result = await CategoryService.updateCategory(
    req.params.id as string,
    req.body,
    req.file
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Category updated successfully",
    data: formatCategory(result),
  });
});

// 5. Soft Delete Category
const softDeleteCategory = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await CategoryService.softDeleteCategory(id);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Category moved to trash",
    data: result,
  });
});

// 6. Get Trashed (Soft Deleted) Categories
const getTrashedCategories = catchAsync(async (req: Request, res: Response) => {
  const result = await CategoryService.getTrashedCategories();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Trashed categories retrieved",
    data: result,
  });
});

// 7. Restore Category from Trash
const restoreCategory = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await CategoryService.restoreCategory(id);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Category restored successfully",
    data: result,
  });
});

// 8. Permanent Delete
const deleteCategory = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await CategoryService.deleteCategory(id);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Category deleted permanently",
    data: result,
  });
});

// 9. Update Status (Enable/Disable)
const updateCategoryStatus = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const { isActive } = req.body;

  const result = await CategoryService.updateCategoryStatus(id, isActive);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: `Category ${isActive ? "enabled" : "disabled"} successfully`,
    data: result,
  });
});

export const categoryController = {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  softDeleteCategory,
  getTrashedCategories,
  restoreCategory,
  deleteCategory,
  updateCategoryStatus,
};
