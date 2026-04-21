import ApiError from "../../../utils/apiErrors";
import { prisma } from "../../lib/prisma";




const addToCart = async (
  actorUserId: string,
  variantId: string,
  quantity: number
) => {
  // 1. Find cart
  let cart = await prisma.cart.findUnique({
    where: { userId: actorUserId }
  });

  // 2. Create cart if not exists
  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId : actorUserId }
    });
  }

  // 3. Check existing cart item
  const existingItem = await prisma.cartItem.findFirst({
    where: {
      cartId: cart.id,
      variantId
    }
  });

  // 4. Update quantity if exists
  if (existingItem) {
    return await prisma.cartItem.update({
      where: { id: existingItem.id },
      data: {
        quantity: existingItem.quantity + quantity
      }
    });
  }

  // 5. Else create new cart item
  return await prisma.cartItem.create({
    data: {
      cartId: cart.id,
      variantId,
      quantity
    }
  });
};



const getMyCart = async (userId: string) => {

  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: {
          variant: true
        }
      }
    }
  });

  if (!cart) return null;

  const now = new Date();

  // CHANGE: ১. প্রতিটি আইটেমের প্রাইস চেক করার জন্য Promise.all এবং map ব্যবহার করা হয়েছে
  const itemsWithPricing = await Promise.all(cart.items.map(async (item) => {
    
    // CHANGE: ২. চেক করা হচ্ছে এই আইটেমটি কি বর্তমানে ফ্ল্যাশ সেলে আছে?
    const flashSale = await prisma.flashSaleProduct.findFirst({
      where: {
        variantId: item.variantId,
        flashSale: {
          isActive: true,
          startDate: { lte: now },
          endDate: { gte: now },
        }
      }
    });

    // CHANGE: ৩. যদি সেলে থাকে তবে salePrice, নাহলে মেইন price
    const unitPrice = flashSale ? flashSale.salePrice : Number(item.variant.price);

    return {
      ...item,
      isFlashSale: !!flashSale, // CHANGE: ফ্রন্টএন্ডে "Flash Sale" ট্যাগ দেখানোর জন্য
      unitPrice, // CHANGE: কার্টে দেখানোর জন্য একক দাম
      totalPrice: item.quantity * unitPrice // CHANGE: মোট দাম ক্যালকুলেশন
    };
  }));

  return {
    ...cart,
    items: itemsWithPricing,
    // CHANGE: ৪. টোটাল অ্যামাউন্ট এখন ফ্ল্যাশ সেল প্রাইস অনুযায়ী আপডেট হবে
    totalAmount: itemsWithPricing.reduce((sum, item) => sum + item.totalPrice, 0)
  };
};

const updateCartItem = async (
  cartItemId: string,
  quantity: number
) => {

  if (quantity <= 0) {
    throw new Error("Quantity must be greater than 0");
  }

  const updatedItem = await prisma.cartItem.update({
    where: { id: cartItemId },
    data: { quantity }
  });

  return updatedItem;
};

const removeCartItem = async (id : string)=>{
  const cartItem = await prisma.cartItem.delete({
    where : {id}
  })

  return cartItem;
}

const clearCart = async (userId: string) => {

  const cart = await prisma.cart.findUnique({
    where: { userId }
  });

  if (!cart) {
    throw new Error("Cart not found");
  }

  const result = await prisma.cartItem.deleteMany({
    where: {
      cartId: cart.id
    }
  });

  return result;
};

export const cartService = {
    addToCart,getMyCart,removeCartItem,updateCartItem,clearCart,
}