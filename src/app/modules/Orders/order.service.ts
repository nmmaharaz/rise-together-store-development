import ApiError from "../../../utils/apiErrors";
import httpStatus from "http-status";
import { prisma } from "../../lib/prisma";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { CouponService } from "../coupon/coupon.service";
import { NotificationService } from "../notification/notification.service";
import config from "../../config";
import { mailTransporter } from "../../../utils/mailer";
import { buildInvoiceEmailTemplate } from "../../../utils/emailTemplate";
import { buildSearchConditions } from "../../helpers/searchHelper";
import { paginationHelper } from "../../helpers/paginationHelper";
import { calculateDeliveryCharge } from "../delivery/delivery.charge.service";

type OrderItemInput = {
  productVariantId: string;
  quantity: number;
};

type Meta = Record<string, any>;

type CreateOrderInput = {
  items: OrderItemInput[];
  paymentMethod: "COD" | "ONLINE" | "SSLCOMMERZ" | "BKASH";
  couponCode?: string;
  deliveryAddress: string;
  recipientName: string;
  recipientPhone: string;
  recipientEmail?: string;
  deliveryType?: number;
  itemType?: number;
};

// create order
const createOrder = async (userId: string, payload: CreateOrderInput) => {
  
  if (!userId) {
    throw new ApiError(httpStatus.BAD_REQUEST, "User ID is required");
  }

  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true },
  });

  if (!existingUser) {
    throw new ApiError(httpStatus.NOT_FOUND, "Authenticated user not found");
  }

  const {
    items,
    paymentMethod,
    couponCode,
    deliveryAddress,
    recipientName,
    recipientPhone,
    recipientEmail,
    deliveryType,
    itemType,
  } = payload;

  
  if (!deliveryAddress || !recipientName || !recipientPhone) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Delivery details (address, name, phone) are required"
    );
  }

  if (!items || items.length === 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Order items are required");
  }

  
  const order = await prisma.$transaction(async (tx) => {
    
    const variants = await tx.productVariant.findMany({
      where: {
        id: { in: items.map((i) => i.productVariantId) },
      },
      include: {
        product: {
          include: { store: true },
        },
      },
    });

    if (variants.length !== items.length) {
      throw new ApiError(httpStatus.NOT_FOUND, "One or more products not found");
    }

    
    const store = variants[0]?.product.store;
    if (!store || !store.id || !store.address) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Store details or pickup address missing");
    }
    const storeId = store.id;

    let totalAmount = 0;
    let totalWeight = 0;
    const now = new Date();
    const orderItemsData = [];

   
    for (const item of items) {
      const variant = variants.find((v) => v.id === item.productVariantId);
      if (!variant) {
        throw new ApiError(httpStatus.NOT_FOUND, `Variant not found for id ${item.productVariantId}`);
      }

      
      const flashSaleProduct = await tx.flashSaleProduct.findFirst({
        where: {
          variantId: variant.id,
          flashSale: {
            isActive: true,
            startDate: { lte: now },
            endDate: { gte: now },
          },
        },
      });

      let currentItemPrice = Number(variant.price);

      if (flashSaleProduct) {
        
        const availableFlashStock = flashSaleProduct.stock - flashSaleProduct.soldCount;
        if (availableFlashStock < item.quantity) {
          throw new ApiError(httpStatus.BAD_REQUEST, `Flash sale stock exhausted for ${variant.product.name}`);
        }
        currentItemPrice = Number(flashSaleProduct.salePrice);

        
        await tx.flashSaleProduct.update({
          where: { id: flashSaleProduct.id },
          data: { soldCount: { increment: item.quantity } },
        });
      } else {
       
        if (variant.stock === null || variant.stock < item.quantity) {
          throw new ApiError(httpStatus.BAD_REQUEST, `Insufficient stock for ${variant.product.name}`);
        }
      }

     
      await tx.productVariant.update({
        where: { id: variant.id },
        data: { stock: { decrement: item.quantity } },
      });

      totalAmount += currentItemPrice * item.quantity;
      totalWeight += Number(variant.weight || 0) * item.quantity;

      orderItemsData.push({
        productId: variant.productId,
        productVariantId: variant.id,
        quantity: item.quantity,
        price: currentItemPrice,
      });
    }

    if (totalWeight <= 0) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Product weight is missing or invalid.");
    }

  
    let discount = 0;
    if (couponCode) {
      const validCoupon = await CouponService.validateCoupon(
        couponCode,
        totalAmount,
        {
          userId,
          storeId,
          productIds: variants.map((v) => v.productId),
          categoryIds: variants.map((v) => v.product.categoryId).filter(Boolean) as string[],
        }
      );

      discount = validCoupon.discountType === "PERCENTAGE"
        ? Math.min((totalAmount * validCoupon.discountValue) / 100, validCoupon.maxDiscount || Infinity)
        : validCoupon.discountValue;

      await tx.coupon.update({ where: { id: validCoupon.id }, data: { usedCount: { increment: 1 } } });
      await tx.couponUsage.create({ data: { userId, couponId: validCoupon.id } });
    }

    const finalAmount = Math.max(0, totalAmount - discount);

    
    const vendorCourier = await tx.vendorCourier.findFirst({
      where: {
        storeId,
        isActive: true,
        courier: { code: "PATHAO", isActive: true },
      },
      include: { courier: true },
    });

    if (!vendorCourier) {
      throw new ApiError(httpStatus.BAD_REQUEST, "No active Pathao courier configured for this store");
    }

    
    const chargeInfo = await calculateDeliveryCharge(deliveryAddress, totalWeight, "PATHAO");
    const finalDeliveryCharge = Number(chargeInfo.finalCharge || 0);
    const payableAmount = finalAmount + finalDeliveryCharge;

    const merchantOrderId = `ORD-${Date.now()}`;

    
    return await tx.order.create({
      data: {
        userId,
        storeId,
        status: OrderStatus.PLACED,
        paymentMethod,
        paymentStatus: PaymentStatus.UNPAID,
        totalAmount: payableAmount,
        deliveryCharge: finalDeliveryCharge,
        totalWeight,
        couponCode: couponCode || null,
        deliveryAddress,
        recipientName,
        recipientPhone,
        recipientEmail: recipientEmail || null,
        deliveryZoneId: chargeInfo.matchedZone?.id ?? null,
        shipment: {
          create: {
            storeId,
            courierId: vendorCourier.courierId,
            status: "CREATED",
            pickupAddress: store.address,
            deliveryAddress,
            recipientName,
            recipientPhone,
            merchantOrderId,
            itemWeightKg: Number((totalWeight / 1000).toFixed(2)),
            deliveryType: deliveryType ?? 48,
            itemType: itemType ?? 2,
            courierCharge: finalDeliveryCharge,
            codAmount: paymentMethod === "COD" ? payableAmount : 0,
          },
        },
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: { include: { product: true } },
        shipment: true,
      },
    });
  });

  
  try {
    await NotificationService.createNotification({
      userId: order.userId as string,
      title: "Order Placed",
      message: `Your order #${order.id.slice(-8).toUpperCase()} has been placed successfully.`,
      type: "ORDER_CREATED",
      metadata: { orderId: order.id },
    });
  } catch (e) {
    console.error("🔔 Order notification failed:", e);
  }

  return order;
};



export const orderService = {
  createOrder,
};
// confirm order
const confirmOrder = async (orderId: string, meta?: Meta) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          emailNotificationEnabled: true,
        },
      },
      store: { select: { name: true, address: true } },
      items: { include: { product: { select: { name: true } } } },
    },
  });

  if (!order) throw new ApiError(httpStatus.NOT_FOUND, "Order not found");

  if (
    order.status === OrderStatus.CONFIRMED &&
    order.paymentStatus === PaymentStatus.PAID
  ) {
    return order;
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.PAID,
    },
    select: { id: true, userId: true, status: true },
  });

  await NotificationService.createNotification({
    userId: updated.userId as string,
    title: "Payment Successful ✅",
    message: `Your order #${updated.id} has been confirmed.`,
    type: "PAYMENT_SUCCESS",
    metadata: { orderId: updated.id, ...meta },
  });

  try {
    const user = order.user;
    const shouldSendInvoice =
      !!user?.email && user.emailNotificationEnabled !== false;

    if (shouldSendInvoice) {
      const items = (order.items ?? []).map((it) => ({
        name: it.product?.name ?? "Item",
        quantity: it.quantity,
        price: it.price,
        lineTotal: it.price * it.quantity,
      }));

      const html = buildInvoiceEmailTemplate({
        customerName: order.recipientName ?? user?.name,
        customerEmail: user?.email ?? order.recipientEmail,
        orderId: order.id,
        createdAt: order.createdAt,
        totalAmount: order.totalAmount,
        storeName: order.store?.name,
        storeAddress: order.store?.address,
        deliveryAddress: order.deliveryAddress,
        items,
      });

      await mailTransporter.sendMail({
        from: process.env.EMAIL_FROM || config.email_from || config.email_user,
        to: user!.email!,
        subject: `Invoice for Order #${order.id.slice(0, 8)}`,
        html,
      });
    }
  } catch (e) {
    console.error("📧 Invoice email failed:", e);
  }

  return updated;
};

const cancelOrder = async (orderId: string, meta?: Meta) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, userId: true, status: true },
  });

  if (!order) throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  if (order.status === OrderStatus.CANCELLED) return order;

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: OrderStatus.CANCELLED,
      paymentStatus: PaymentStatus.PENDING,
    },
    select: { id: true, userId: true, status: true, paymentStatus: true },
  });

  await NotificationService.createNotification({
    userId: updated.userId as string,
    title: "Payment Failed or Order Cancelled",
    message: `Payment failed/cancelled for order #${updated.id}.`,
    type: "PAYMENT_FAILED",
    metadata: { orderId: updated.id, ...meta },
  });

  return updated;
};

// GET ALL ORDERS (My Orders)
const getAllOrders = async (userId: string, query: any = {}) => {
  const {
    searchTerm,
    status,
    paymentStatus,
    fromDate,
    toDate,
    ...paginationOptions
  } = query;

  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(paginationOptions);

  const andConditions: any[] = [{ userId }];

  if (searchTerm) {
    andConditions.push(
      buildSearchConditions(searchTerm, [
        "recipientName",
        "recipientPhone",
        "recipientEmail",
      ])
    );
  }

  if (status) {
    andConditions.push({ status });
  }

  if (paymentStatus) {
    andConditions.push({ paymentStatus });
  }

  if (fromDate && toDate) {
    andConditions.push({
      createdAt: {
        gte: new Date(fromDate),
        lte: new Date(toDate),
      },
    });
  }

  const whereConditions = andConditions.length ? { AND: andConditions } : {};

  const data = await prisma.order.findMany({
    where: whereConditions,
    skip,
    take: limit,
    orderBy: {
      [sortBy || "createdAt"]: sortOrder || "desc",
    },
    include: {
      items: {
        select: {
          id: true,
          productVariantId: true,
          quantity: true,
          price: true,
        },
      },
      shipment: true,
    },
  });

  const total = await prisma.order.count({
    where: whereConditions,
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data,
  };
};

// get single order
const getSingleOrder = async (orderId: string, userId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: {
      items: {
        include: { product: true },
      },
      shipment: true,
    },
  });

  if (!order) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }

  return order;
};

// update order
const updateOrder = async (
  orderId: string,
  userId: string,
  payload: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
  }
) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
  });

  if (!order) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }

  if (order.status === OrderStatus.DELIVERED) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Delivered order cannot be updated"
    );
  }

  await NotificationService.createNotification({
    userId: order.userId as string,
    title: "Order Updated",
    message: `Your order #${order.id} has been updated.`,
    type: "ORDER_UPDATED",
    metadata: { orderId: order.id },
  });

  return prisma.order.update({
    where: { id: orderId },
    data: payload,
  });
};

// delete order
const deleteOrder = async (orderId: string, userId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
  });

  if (!order) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }

  if (order.status !== OrderStatus.PLACED) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only placed orders can be deleted"
    );
  }

  await prisma.order.delete({
    where: { id: orderId },
  });

  await NotificationService.createNotification({
    userId: order.userId as string,
    title: "Order Deleted",
    message: `Your order #${order.id} has been deleted.`,
    type: "ORDER_DELETED",
    metadata: { orderId: order.id },
  });

  return null;
};

const getOrderSummary = async (userId: string, query: any) => {
  const { fromDate, toDate, type } = query;

  let dateFilter: any = {};

  if (!fromDate && !toDate && type !== "lifetime") {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    dateFilter = {
      createdAt: {
        gte: todayStart,
      },
    };
  }

  if (fromDate && toDate) {
    dateFilter = {
      createdAt: {
        gte: new Date(fromDate),
        lte: new Date(toDate),
      },
    };
  }

  const where = {
    userId,
    ...dateFilter,
  };

  const totalOrders = await prisma.order.count({ where });

  const revenue = await prisma.order.aggregate({
    where: {
      ...where,
      paymentStatus: "PAID",
    },
    _sum: {
      totalAmount: true,
    },
  });

  const delivered = await prisma.order.count({
    where: { ...where, status: "DELIVERED" },
  });

  const cancelled = await prisma.order.count({
    where: { ...where, status: "CANCELLED" },
  });

  return {
    totalOrders,
    totalRevenue: revenue._sum.totalAmount || 0,
    deliveredOrders: delivered,
    cancelledOrders: cancelled,
  };
};

export const OrderService = {
  cancelOrder,
  confirmOrder,
  createOrder,
  getAllOrders,
  getSingleOrder,
  updateOrder,
  deleteOrder,
  getOrderSummary,
};