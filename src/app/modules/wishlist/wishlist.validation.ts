import { z } from "zod";

const toggleWishlistSchema = z.object({
  body: z.object({
    variantId: z
      .string()
      .min(1, { message: "variantId is required" }) 
      .cuid({ message: "Invalid UUID format" }), 
  }),
});

const removeFromWishlistSchema = z.object({
  params: z.object({
    variantId: z
      .string()
      .min(1, { message: "variantId param is required" })
      .uuid({ message: "Invalid UUID format" }),
  }),
});

// Validation for DELETE /wishlist/clear (Even if empty, good for consistency)
const clearWishlistSchema = z.object({
  body: z.object({}).optional(),
});

export const WishlistValidation = {
  toggleWishlistSchema,
  removeFromWishlistSchema,
  clearWishlistSchema
};