import { prisma } from "../../lib/prisma";
import { ToggleWishlistResult } from "./wishlist.type";

export async function toggleWishlist(userId: string, variantId: string): Promise<ToggleWishlistResult> {
  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_variantId: { userId, variantId } },
  });

  if (existing) {
    await prisma.wishlistItem.delete({
      where: { userId_variantId: { userId, variantId } },
    });
    return { added: false, variantId };
  }

  await prisma.wishlistItem.create({
    data: { userId, variantId },
  });
  return { added: true, variantId };
}



export async function getUserWishlist(userId: string) {
  const items = await prisma.wishlistItem.findMany({
    where: {
      userId,
      variant: {
        product: {
          isDeleted: false,
          status: "ACTIVE",
        },
      },
    },
    include: {
      variant: {
        select: {
          id: true,
          sku: true,
          price: true,
          stock: true,
          isDefault: true,
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              brand: true,
              
              
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Format clean response
  const data = items.map((item) => ({
    wishlistId: item.id,
    variantId: item.variant.id,
    sku: item.variant.sku,
    price: item.variant.price,
    stock: item.variant.stock,
    product: item.variant.product,
  }));

  return {
    data,
    meta: {
      total: data.length,
    },
  };
}

export async function removeFromWishlist(userId: string, variantId: string) {
  const result = await prisma.wishlistItem.deleteMany({
    where: {
      userId,
      variantId,
    },
  });

  return {
    success: result.count > 0,
    message:
      result.count > 0
        ? "Removed from wishlist"
        : "Item not found in wishlist",
  };
}

export async function getWishlistCount(userId: string): Promise<number> {
  return prisma.wishlistItem.count({ where: { userId } });
}

export async function clearWishlist(userId: string) {
  const result = await prisma.wishlistItem.deleteMany({
    where: { userId },
  });

  return {
    success: true,
    deletedCount: result.count,
  };
}