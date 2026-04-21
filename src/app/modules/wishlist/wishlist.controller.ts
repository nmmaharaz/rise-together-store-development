import { Request, Response } from "express";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import * as WishlistService from "./wishlist.service";

const toggleWishlist = catchAsync(async (req: Request, res: Response) => {
  // Fix: Check for undefined and access id correctly
  const userId = req.user?.userId;
  if (!userId) throw new Error("Unauthorized");

  const { variantId } = req.body;
  const result = await WishlistService.toggleWishlist(userId, variantId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: result.added ? "Added to wishlist" : "Removed from wishlist",
    data: result,
  });
});

const getWishlist = catchAsync(async (req: Request, res: Response) => {

  const userId = req.user?.userId;
  if (!userId) throw new Error("Unauthorized");

  const result = await WishlistService.getUserWishlist(userId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Wishlist retrieved successfully",
    data: result,
  });
});

const removeFromWishlist = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  if (!userId) throw new Error("Unauthorized");

  // FIX: Force variantId to be a string to satisfy the Service type
  const variantId = req.params.variantId as string;
  
  await WishlistService.removeFromWishlist(userId, variantId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Item removed from wishlist",
    data: null,
  });
});

const getWishlistCount = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  if (!userId) throw new Error("Unauthorized");

  const count = await WishlistService.getWishlistCount(userId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Wishlist count retrieved",
    data: { count },
  });
});

const clearWishlist = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  if (!userId) throw new Error("Unauthorized");

  const result = await WishlistService.clearWishlist(userId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Wishlist cleared successfully",
    data: result,
  });
});

export const wishlistController = {
  toggleWishlist,
  getWishlist,
  removeFromWishlist,
  getWishlistCount,
  clearWishlist
};


