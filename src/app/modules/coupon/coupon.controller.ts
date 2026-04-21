import { Request, Response } from "express";
import httpStatus from "http-status";
import { CouponService } from "./coupon.service";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";

const checkCoupon = catchAsync(async (req: Request, res: Response) => {
  
  const { code, totalAmount, context, storeId, productIds, categoryIds } = req.body;
  const userId = (req as any).user.id;

  const result = await CouponService.validateCoupon(
    code, 
    totalAmount, 
    { 
      userId,
      storeId: context?.storeId || storeId, 
      productIds: context?.productIds || productIds || [], 
      categoryIds: context?.categoryIds || categoryIds || []
    }
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Coupon applied successfully!",
    data: result,
  });
});

const createCoupon = catchAsync(async (req: Request, res: Response) => {
  const result = await CouponService.createCoupon(req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Coupon created successfully",
    data: result,
  });
});

const getSingleCoupon = catchAsync(async (req: Request, res: Response) => {
  // FIX: Type casting params to ensure 'id' is a string, not string[]
  const { id } = req.params as { id: string }; 
  const result = await CouponService.getSingleCoupon(id);
  
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Coupon retrieved successfully",
    data: result,
  });
});

const updateCoupon = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await CouponService.updateCoupon(id, req.body);
  
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Coupon updated successfully",
    data: result,
  });
});

const deleteCoupon = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  await CouponService.deleteCoupon(id);
  
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Coupon deleted successfully",
    data: null,
  });
});

const getAllCoupons = catchAsync(async (req: Request, res: Response) => {
  const result = await CouponService.getAllCoupons();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Coupons retrieved successfully",
    data: result,
  });
});

export const CouponController = {
  checkCoupon,
  createCoupon,
  getAllCoupons,
  getSingleCoupon,
  updateCoupon,
  deleteCoupon,
};