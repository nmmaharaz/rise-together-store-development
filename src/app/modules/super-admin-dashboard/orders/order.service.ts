import { Prisma, OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "../../../lib/prisma";

// ─────────────────────────────────────
// 1. GET ALL ORDERS
// ─────────────────────────────────────
const getAllOrders = async (query: {
  status?: string;
  paymentStatus?: string;
  storeId?: string;
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
}) => {
  const {
    status,
    paymentStatus,
    storeId,
    search,
    dateFrom,
    dateTo,
    page,
    limit,
    sortBy,
    sortOrder,
  } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.OrderWhereInput = {};

  if (status) {
    where.status = status as OrderStatus;
  }

  if (paymentStatus) {
    where.paymentStatus = paymentStatus as PaymentStatus;
  }

  if (storeId) {
    where.storeId = storeId;
  }

  if (search) {
    where.OR = [
      { id: { contains: search, mode: "insensitive" } },
      { user: { name: { contains: search, mode: "insensitive" } } },
      { user: { email: { contains: search, mode: "insensitive" } } },
      { store: { name: { contains: search, mode: "insensitive" } } },
    ];
  }

  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt.gte = dateFrom;
    if (dateTo) where.createdAt.lte = dateTo;
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        totalAmount: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        createdAt: true,
        user: {
          select: { id: true, name: true, email: true },
        },
        store: {
          select: { id: true, name: true },
        },
        _count: {
          select: { items: true },
        },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    orders,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ─────────────────────────────────────
// 2. GET ORDER STATS
// ─────────────────────────────────────
const getOrderStats = async () => {
  const [total, pending, confirmed, shipped, delivered, cancelled] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: OrderStatus.PLACED } }),
      prisma.order.count({ where: { status: OrderStatus.CONFIRMED } }),
      prisma.order.count({ where: { status: OrderStatus.SHIPPED } }),
      prisma.order.count({ where: { status: OrderStatus.DELIVERED } }),
      prisma.order.count({ where: { status: OrderStatus.CANCELLED } }),
    ]);

  // Total revenue from delivered orders
  const revenueResult = await prisma.order.aggregate({
    where: { status: OrderStatus.DELIVERED },
    _sum: { totalAmount: true },
  });

  // This month's orders
  const thisMonthStart = new Date();
  thisMonthStart.setDate(1);
  thisMonthStart.setHours(0, 0, 0, 0);

  const thisMonthOrders = await prisma.order.count({
    where: { createdAt: { gte: thisMonthStart } },
  });

  return {
    total,
    pending,
    confirmed,
    shipped,
    delivered,
    cancelled,
    totalRevenue: revenueResult._sum.totalAmount || 0,
    thisMonthOrders,
  };
};

// ─────────────────────────────────────
// 3. GET SINGLE ORDER
// ─────────────────────────────────────
const getOrderById = async (id: string) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          userProfile: {
            select: { phone: true, address: true, city: true },
          },
        },
      },
      store: {
        select: { id: true, name: true, slug: true },
      },
      items: {
        select: {
          id: true,
          quantity: true,
          price: true,
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              productMedia: {
                select: { url: true },
                where: { isMain: true },
                take: 1,
              },
            },
          },
          productVariantId: true,
        },
      },
      payments: {
        select: {
          id: true,
          amount: true,
          paymentMethod: true,
          paymentStatus: true,
          transactionId: true,
          paidAt: true,
        },
      },
    },
  });

  if (!order) {
    const error: any = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  return order;
};

// ─────────────────────────────────────
// 4. UPDATE ORDER STATUS
// ─────────────────────────────────────
const updateOrderStatus = async (id: string, status: string) => {
  const order = await prisma.order.findUnique({ where: { id } });

  if (!order) {
    const error: any = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  if (order.status === OrderStatus.DELIVERED) {
    const error: any = new Error("Cannot change status of a delivered order");
    error.statusCode = 400;
    throw error;
  }

  if (order.status === OrderStatus.CANCELLED) {
    const error: any = new Error("Cannot change status of a cancelled order");
    error.statusCode = 400;
    throw error;
  }

  // Auto-update paymentStatus when delivered
  const updateData: Prisma.OrderUpdateInput = {
    status: status as OrderStatus,
  };

  if (status === "DELIVERED") {
    updateData.paymentStatus = PaymentStatus.PAID;
  }

  return await prisma.order.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      status: true,
      paymentStatus: true,
      totalAmount: true,
      updatedAt: true,
      user: { select: { id: true, name: true } },
      store: { select: { id: true, name: true } },
    },
  });
};

// ─────────────────────────────────────
// 5. SOFT DELETE ORDER (CANCEL)
// ─────────────────────────────────────
const softDeleteOrder = async (id: string) => {
  const order = await prisma.order.findUnique({ where: { id } });

  if (!order) {
    const error: any = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  if (order.status === OrderStatus.CANCELLED) {
    const error: any = new Error("Order is already cancelled");
    error.statusCode = 400;
    throw error;
  }

  if (order.status === OrderStatus.DELIVERED) {
    const error: any = new Error("Cannot delete a delivered order");
    error.statusCode = 400;
    throw error;
  }

  return await prisma.order.update({
    where: { id },
    data: {
      status: OrderStatus.CANCELLED,
    },
    select: {
      id: true,
      status: true,
      totalAmount: true,
      updatedAt: true,
    },
  });
};

export const OrderService = {
  getAllOrders,
  getOrderStats,
  getOrderById,
  updateOrderStatus,
  softDeleteOrder,
};
