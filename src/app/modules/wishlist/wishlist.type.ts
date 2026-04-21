import { ProductStatus } from "@prisma/client";

export interface WishlistProductInfo {
  id: string;
  name: string;
  slug: string;
  brand?: string;
  mainImage: string;
}

export interface WishlistResponse {
  wishlistId: string;
  addedAt: Date;
  variant: {
    id: string;
    sku: string;
    price: number;
    basePrice?: number;
    stock: number;
    attributes: Array<{ attribute: string; value: string }>;
  };
  product: WishlistProductInfo;
}

export type ToggleWishlistResult = {
  added: boolean;
  variantId: string;
};