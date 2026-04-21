export type CouponContext = {
  userId: string;
  storeId?: string;
  categoryIds?: string[]; // IDs of items currently in the user's cart
  productIds?: string[];  // IDs of items currently in the user's cart
};

export type ICreateCouponInput = {
  code: string;
  discountAmount: number;
  discountType: "FIXED" | "PERCENTAGE";
  startDate: Date | string;
  endDate: Date | string;
  minOrderAmount?: number;
  usageLimit?: number;
  isActive?: boolean;
  storeId: string;
  categoryId?: string;
  productId?: string;
};