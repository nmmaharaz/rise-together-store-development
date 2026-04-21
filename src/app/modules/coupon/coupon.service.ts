import ApiError from "../../../utils/apiErrors";
import httpStatus from "http-status";
import { prisma } from "../../lib/prisma";
import { Coupon } from "@prisma/client";
import { CouponContext, ICreateCouponInput } from "./coupon.type";



const createCoupon = async (data: ICreateCouponInput): Promise<Coupon> => {
  return await prisma.coupon.create({ data: data as any });
};

const validateCoupon = async (
  code: string,
  totalAmount: number,
  context: CouponContext
): Promise<Coupon> => {
  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon) throw new ApiError(httpStatus.NOT_FOUND, "Coupon code not found!");
  if (!coupon.isActive) throw new ApiError(httpStatus.BAD_REQUEST, "This coupon is inactive.");

  // 1 user 1 time use
  const alreadyUsed = await prisma.couponUsage.findUnique({
    where: {
      userId_couponId: {
        userId: context.userId,
        couponId: coupon.id,
      },
    },
  });

  if (alreadyUsed) {
    throw new ApiError(httpStatus.BAD_REQUEST, "You have already used this coupon!");
  }

  // ----------------------------
  // 1. Time Validation (UTC safe)
  // ----------------------------
  const now = new Date();
  const startDate = new Date(coupon.startDate);
  const endDate = new Date(coupon.endDate);

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()))
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid coupon date.");

  if (startDate > endDate)
    throw new ApiError(httpStatus.BAD_REQUEST, "Coupon start date cannot be after end date.");
  if (now < startDate) throw new ApiError(httpStatus.BAD_REQUEST, "Coupon has not started yet.");
  if (now > endDate) throw new ApiError(httpStatus.BAD_REQUEST, "Coupon has expired.");

  // ----------------------------
  // 2. Usage Limit
  // ----------------------------
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit)
    throw new ApiError(httpStatus.BAD_REQUEST, "Coupon usage limit reached.");

  // ----------------------------
  // 3. Scope Validation
  // Store-wide
  if (coupon.storeId && coupon.storeId !== context.storeId)
    throw new ApiError(httpStatus.BAD_REQUEST, "This coupon is only valid for this store.");

  // Category-specific
  if (coupon.categoryId) {
    const cartCategories = context.categoryIds || [];
    if (!cartCategories.includes(coupon.categoryId))
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "This coupon is only valid for the specific category in your cart."
      );
  }

  // Product-specific
  if (coupon.productId) {
    const cartProducts = context.productIds || [];
    if (!cartProducts.includes(coupon.productId))
      throw new ApiError(httpStatus.BAD_REQUEST, "This coupon is only valid for the specific product.");
  }

  // ----------------------------
  // 4. Minimum Order Amount
  // ----------------------------
  if (totalAmount < (coupon.minOrderAmount || 0))
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Minimum order of ${coupon.minOrderAmount} BDT required.`
    );

  return coupon;
};

// Get all coupons
const getAllCoupons = async () => {
  return await prisma.coupon.findMany({
    orderBy: { createdAt: 'desc' },
  });
};

// Get single coupon by ID
const getSingleCoupon = async (id: string) => {
  const result = await prisma.coupon.findUnique({ where: { id } });
  if (!result) throw new ApiError(httpStatus.NOT_FOUND, "Coupon not found");
  return result;
};

// Update coupon
const updateCoupon = async (id: string, data: Partial<Coupon>) => {
  const isExist = await prisma.coupon.findUnique({ where: { id } });
  if (!isExist) throw new ApiError(httpStatus.NOT_FOUND, "Coupon not found");

  return await prisma.coupon.update({
    where: { id },
    data,
  });
};

// Delete coupon
const deleteCoupon = async (id: string) => {
  const isExist = await prisma.coupon.findUnique({ where: { id } });
  if (!isExist) throw new ApiError(httpStatus.NOT_FOUND, "Coupon not found");

  return await prisma.coupon.delete({ where: { id } });
};

export const CouponService = { 
  createCoupon, 
  validateCoupon, 
  getAllCoupons, 
  getSingleCoupon, 
  updateCoupon, 
  deleteCoupon 
};