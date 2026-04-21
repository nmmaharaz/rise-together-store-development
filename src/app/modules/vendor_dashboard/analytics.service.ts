// ============================================
// FILE: src/modules/analytics/analytics.service.ts
// PURPOSE: Business logic and database queries
// ============================================

import { prisma } from "../../lib/prisma";
import {
  getDateRangeFromPreset,
  getComparisonDateRange,
  calculatePercentageChange,
} from "./analytics.dateUtils";


// ─────────────────────────────────────
// SHARED ANALYTICS HELPER (defined once)
// ─────────────────────────────────────
const getStoreAnalytics = async (storeId: string) => {
  const now = new Date();
  const MONTHS = 6;

  const monthRanges = Array.from({ length: MONTHS }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
    return {
      label: start.toLocaleString('default', { month: 'short', year: 'numeric' }),
      start,
      end,
    };
  }).reverse();

  const [totalRevenue, productCount, monthlyData] = await Promise.all([
    prisma.order.aggregate({
      where: { storeId, paymentStatus: 'PAID' },
      _sum: { totalAmount: true },
    }),

    prisma.product.count({
      where: { storeId },
    }),

    Promise.all(
      monthRanges.map(async (range) => {
        const [totalOrders, cancelledOrders, revenue] = await Promise.all([
          prisma.order.count({
            where: {
              storeId,
              createdAt: { gte: range.start, lte: range.end },
            },
          }),
          prisma.order.count({
            where: {
              storeId,
              status: 'CANCELLED',
              createdAt: { gte: range.start, lte: range.end },
            },
          }),
          prisma.order.aggregate({
            where: {
              storeId,
              paymentStatus: 'PAID',
              createdAt: { gte: range.start, lte: range.end },
            },
            _sum: { totalAmount: true },
          }),
        ]);

        return {
          month: range.label,
          totalOrders,
          cancelledOrders,
          revenue: revenue._sum.totalAmount ?? 0,
        };
      })
    ),
  ]);
}

// ─────────────────────────────────────
// 3. GET SINGLE STORE BY ID
// ─────────────────────────────────────
export const getStoreById = async (id: string) => {
  const store = await prisma.store.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          userProfile: {
            select: {
              phone: true,
              avatar: true,
              address: true,
            },
          },
        },
      },
      category: {
        select: { id: true, name: true },
      },
      domains: {
        select: {
          id: true,
          type: true,
          subdomain: true,
          customDomain: true,
          status: true,
        },
      },
      _count: {
        select: { products: true, orders: true },
      },
    },
  });

  if (!store) {
    const error: any = new Error('Store not found');
    error.statusCode = 404;
    throw error;
  }

  // Get current subscription & plan
  const subscription = await prisma.subscription.findFirst({
    where: { userId: store.userId, status: 'ACTIVE' },
    include: {
      plan: {
        select: { id: true, title: true, price: true, duration: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // ── Attach analytics ─────────────────────────────────────────
  const analytics = await getStoreAnalytics(id);

  return { ...store, subscription, analytics };
};

// ✅  Revenue with date filtering
export const getRevenueWithDateFilter = async (
  storeId: string,
  dateRange?: string,
  startDate?: Date,
  endDate?: Date,
  compare?: boolean,
) => {
  // Determine date range
  let range;
  if (dateRange && dateRange !== "custom") {
    range = getDateRangeFromPreset(dateRange);
  } else if (startDate && endDate) {
    range = { startDate, endDate };
  } else {
    range = getDateRangeFromPreset("last_30_days");
  }

  // Get current period data
  const orders = await prisma.order.findMany({
    where: {
      items: { some: { product: { storeId } } },
      paymentStatus: "PAID",
      createdAt: {
        gte: range.startDate,
        lte: range.endDate,
      },
    },
    select: {
      totalAmount: true,
      createdAt: true,
    },
  });

  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const orderCount = orders.length;
  const avgOrderValue = orderCount > 0 ? totalRevenue / orderCount : 0;

  const result: any = {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    orderCount,
    averageOrderValue: Math.round(avgOrderValue * 100) / 100,
    dateRange: {
      startDate: range.startDate.toISOString(),
      endDate: range.endDate.toISOString(),
    },
  };

  // ✅ Comparison mode
  if (compare) {
    const prevRange = getComparisonDateRange(range.startDate, range.endDate);

    const prevOrders = await prisma.order.findMany({
      where: {
        items: { some: { product: { storeId } } },
        paymentStatus: "PAID",
        createdAt: {
          gte: prevRange.startDate,
          lte: prevRange.endDate,
        },
      },
      select: { totalAmount: true },
    });

    const prevRevenue = prevOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const prevCount = prevOrders.length;

    result.comparison = {
      previousRevenue: Math.round(prevRevenue * 100) / 100,
      previousOrderCount: prevCount,
      revenueChange: calculatePercentageChange(totalRevenue, prevRevenue),
      orderChange: calculatePercentageChange(orderCount, prevCount),
      dateRange: {
        startDate: prevRange.startDate.toISOString(),
        endDate: prevRange.endDate.toISOString(),
      },
    };
  }

  return result;
};

// ✅ NEW: Orders with date filtering
export const getOrdersWithDateFilter = async (
  storeId: string,
  dateRange?: string,
  startDate?: Date,
  endDate?: Date,
) => {
  let range;
  if (dateRange && dateRange !== "custom") {
    range = getDateRangeFromPreset(dateRange);
  } else if (startDate && endDate) {
    range = { startDate, endDate };
  } else {
    range = getDateRangeFromPreset("last_30_days");
  }

  const orders = await prisma.order.findMany({
    where: {
      items: { some: { product: { storeId } } },
      createdAt: {
        gte: range.startDate,
        lte: range.endDate,
      },
    },
    select: {
      status: true,
      totalAmount: true,
    },
  });

  const statusMap = new Map<string, { count: number; amount: number }>();

  orders.forEach((order) => {
    if (!statusMap.has(order.status)) {
      statusMap.set(order.status, { count: 0, amount: 0 });
    }
    const data = statusMap.get(order.status)!;
    data.count += 1;
    data.amount += order.totalAmount;
  });

  const totalOrders = orders.length;

  const result = Array.from(statusMap.entries()).map(([status, data]) => ({
    status,
    count: data.count,
    percentage:
      totalOrders > 0
        ? Math.round((data.count / totalOrders) * 100 * 100) / 100
        : 0,
    totalAmount: Math.round(data.amount * 100) / 100,
  }));

  return {
    data: result.sort((a, b) => b.count - a.count),
    dateRange: {
      startDate: range.startDate.toISOString(),
      endDate: range.endDate.toISOString(),
    },
  };
};

// ==========================================
// REVENUE ANALYTICS
// ==========================================

export const getTotalRevenue = async (storeId: string) => {
  const orders = await prisma.order.findMany({
    where: {
      items: {
        some: {
          product: { storeId },
        },
      },
    },
    select: {
      totalAmount: true,
      paymentStatus: true,
    },
  });

  const totalRevenue = orders.reduce(
    (sum, order) => sum + order.totalAmount,
    0,
  );
  const paidRevenue = orders
    .filter((order) => order.paymentStatus === "PAID")
    .reduce((sum, order) => sum + order.totalAmount, 0);
  const unpaidRevenue = totalRevenue - paidRevenue;
  const averageOrderValue =
    orders.length > 0 ? totalRevenue / orders.length : 0;

  return {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    paidRevenue: Math.round(paidRevenue * 100) / 100,
    unpaidRevenue: Math.round(unpaidRevenue * 100) / 100,
    averageOrderValue: Math.round(averageOrderValue * 100) / 100,
    currency: "BDT",
  };
};

export const getMonthlyRevenue = async (
  storeId: string,
  year?: number,
  month?: number,
) => {
  const whereClause: any = {
    items: {
      some: {
        product: { storeId },
      },
    },
    paymentStatus: "PAID",
  };

  if (year) {
    const startDate = new Date(year, month ? month - 1 : 0, 1);
    const endDate = month
      ? new Date(year, month, 0, 23, 59, 59)
      : new Date(year, 11, 31, 23, 59, 59);

    whereClause.createdAt = {
      gte: startDate,
      lte: endDate,
    };
  } else {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    whereClause.createdAt = { gte: sixMonthsAgo };
  }

  const orders = await prisma.order.findMany({
    where: whereClause,
    select: {
      totalAmount: true,
      createdAt: true,
    },
  });

  const monthlyData = new Map<string, { revenue: number; count: number }>();

  orders.forEach((order) => {
    const monthKey = `${order.createdAt.getFullYear()}-${String(
      order.createdAt.getMonth() + 1,
    ).padStart(2, "0")}`;

    if (!monthlyData.has(monthKey)) {
      monthlyData.set(monthKey, { revenue: 0, count: 0 });
    }

    const data = monthlyData.get(monthKey)!;
    data.revenue += order.totalAmount;
    data.count += 1;
  });

  const result = Array.from(monthlyData.entries())
    .map(([month, data]) => ({
      month,
      revenue: Math.round(data.revenue * 100) / 100,
      orderCount: data.count,
      averageOrderValue: Math.round((data.revenue / data.count) * 100) / 100,
    }))
    .sort((a, b) => b.month.localeCompare(a.month));

  return result;
};

// getDailyRevenue with date filtering for charts

export const getDailyRevenue = async (
  storeId: string,
  startDate?: string,
  endDate?: string
) => {
  // ===============================
  // 1. Prepare Date Range
  // ===============================
  let start: Date;
  let end: Date;

  if (startDate && endDate) {
    start = new Date(startDate);
    end = new Date(endDate);
  } else {
    end = new Date();
    start = new Date();
    start.setDate(end.getDate() - 6); // last 7 days
  }

  // normalize time (important 🔥)
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  // ===============================
  // 2. Query DB
  // ===============================
  const orders = await prisma.order.findMany({
    where: {
      paymentStatus: "PAID",
      createdAt: {
        gte: start,
        lte: end,
      },
      items: {
        some: {
          product: { storeId },
        },
      },
    },
    select: {
      totalAmount: true,
      createdAt: true,
    },
  });

  // ===============================
  // 3. Group by Date
  // ===============================
  const dailyMap = new Map<string, number>();

  orders.forEach((order) => {
    const dateKey = order.createdAt.toISOString().split("T")[0];

    dailyMap.set(
      dateKey,
      (dailyMap.get(dateKey) || 0) + order.totalAmount
    );
  });

  // ===============================
  // 4. Fill Missing Dates (IMPORTANT)
  // ===============================
  const result: { date: string; revenue: number }[] = [];

  const current = new Date(start);

  while (current <= end) {
    const dateKey = current.toISOString().split("T")[0];

    result.push({
      date: dateKey,
      revenue: Math.round((dailyMap.get(dateKey) || 0) * 100) / 100,
    });

    current.setDate(current.getDate() + 1);
  }

  // ===============================
  // 5. Return Sorted Data
  // ===============================
  return result.sort((a, b) => a.date.localeCompare(b.date));
};



// ==========================================
// ORDER ANALYTICS
// ==========================================

export const getOrderStatusBreakdown = async (storeId: string) => {
  const orders = await prisma.order.findMany({
    where: {
      items: {
        some: {
          product: { storeId },
        },
      },
    },
    select: {
      status: true,
      totalAmount: true,
    },
  });

  const statusMap = new Map<string, { count: number; amount: number }>();

  orders.forEach((order) => {
    if (!statusMap.has(order.status)) {
      statusMap.set(order.status, { count: 0, amount: 0 });
    }
    const data = statusMap.get(order.status)!;
    data.count += 1;
    data.amount += order.totalAmount;
  });

  const totalOrders = orders.length;

  const result = Array.from(statusMap.entries()).map(([status, data]) => ({
    status,
    count: data.count,
    percentage:
      totalOrders > 0
        ? Math.round((data.count / totalOrders) * 100 * 100) / 100
        : 0,
    totalAmount: Math.round(data.amount * 100) / 100,
  }));

  return result.sort((a, b) => b.count - a.count);
};

// ==========================================
// DASHBOARD OVERVIEW
// ==========================================

export const getDashboardOverview = async (storeId: string) => {
  const revenueData = await getTotalRevenue(storeId);

  const totalOrders = await prisma.order.count({
    where: {
      items: {
        some: {
          product: { storeId },
        },
      },
    },
  });

  const uniqueCustomers = await prisma.order.findMany({
    where: {
      items: {
        some: {
          product: { storeId },
        },
      },
    },
    select: { userId: true },
    distinct: ["userId"],
  });

  const orderStatusBreakdown = await getOrderStatusBreakdown(storeId);

  const topProduct = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: {
      product: { storeId },
    },
    _sum: { quantity: true },
    orderBy: {
      _sum: { quantity: "desc" },
    },
    take: 1,
  });

  let topSellingProduct = null;
  if (topProduct.length > 0 && topProduct[0].productId) {
    const product = await prisma.product.findUnique({
      where: { id: topProduct[0].productId },
      select: { name: true },
    });

    topSellingProduct = {
      name: product?.name || "Unknown",
      totalSold: topProduct[0]._sum.quantity || 0,
    };
  }

  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    0,
    23,
    59,
    59,
  );

  const currentMonthOrders = await prisma.order.count({
    where: {
      items: { some: { product: { storeId } } },
      createdAt: { gte: currentMonthStart },
    },
  });

  const lastMonthOrders = await prisma.order.count({
    where: {
      items: { some: { product: { storeId } } },
      createdAt: { gte: lastMonthStart, lte: lastMonthEnd },
    },
  });

  const currentMonthRevenue = await prisma.order.aggregate({
    where: {
      items: { some: { product: { storeId } } },
      paymentStatus: "PAID",
      createdAt: { gte: currentMonthStart },
    },
    _sum: { totalAmount: true },
  });

  const lastMonthRevenue = await prisma.order.aggregate({
    where: {
      items: { some: { product: { storeId } } },
      paymentStatus: "PAID",
      createdAt: { gte: lastMonthStart, lte: lastMonthEnd },
    },
    _sum: { totalAmount: true },
  });

  const revenueGrowth =
    lastMonthRevenue._sum.totalAmount && lastMonthRevenue._sum.totalAmount > 0
      ? (((currentMonthRevenue._sum.totalAmount || 0) -
          lastMonthRevenue._sum.totalAmount) /
          lastMonthRevenue._sum.totalAmount) *
        100
      : 0;

  const orderGrowth =
    lastMonthOrders > 0
      ? ((currentMonthOrders - lastMonthOrders) / lastMonthOrders) * 100
      : 0;

  return {
    totalRevenue: revenueData.paidRevenue,
    totalOrders,
    averageOrderValue: revenueData.averageOrderValue,
    totalCustomers: uniqueCustomers.length,
    revenueGrowth: Math.round(revenueGrowth * 100) / 100,
    orderGrowth: Math.round(orderGrowth * 100) / 100,
    topSellingProduct,
    orderStatusBreakdown,
  };
};

// ==========================================
// PRODUCT ANALYTICS (PHASE 2)
// ==========================================

export const getTopSellingProducts = async (
  storeId: string,
  limit: number = 10,
) => {
  const topProducts = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: {
      product: { storeId },
    },
    _sum: { quantity: true },
    _count: { productId: true },
    orderBy: {
      _sum: { quantity: "desc" },
    },
    take: limit,
  });

  const productsWithDetails = await Promise.all(
    topProducts.map(async (item) => {
      if (!item.productId) {
        return {
          productId: item.productId,
          productName: "Unknown",
          brand: null,
          slug: null,
          image: null,
          totalSold: item._sum.quantity || 0,
          orderCount: item._count.productId,
        };
      }

      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        select: {
          id: true,
          name: true,
          brand: true,
          slug: true,
          productMedia: {
            where: { isMain: true },
            select: { url: true },
            take: 1,
          },
        },
      });

      return {
        productId: item.productId,
        productName: product?.name || "Unknown",
        brand: product?.brand,
        slug: product?.slug,
        image: product?.productMedia[0]?.url || null,
        totalSold: item._sum.quantity || 0,
        orderCount: item._count.productId,
      };
    }),
  );

  return productsWithDetails;
};

export const getTopRevenueProducts = async (
  storeId: string,
  limit: number = 10,
) => {
  const orderItems = await prisma.orderItem.findMany({
    where: {
      product: { storeId },
      order: { paymentStatus: "PAID" },
    },
    select: {
      productId: true,
      quantity: true,
      price: true,
      product: {
        select: {
          id: true,
          name: true,
          brand: true,
          slug: true,
          productMedia: {
            where: { isMain: true },
            select: { url: true },
            take: 1,
          },
        },
      },
    },
  });

  const productRevenue = new Map<string, any>();

  orderItems.forEach((item) => {
    const productId = item.productId as string;
    const revenue = item.price * item.quantity;

    if (!productRevenue.has(productId)) {
      productRevenue.set(productId, {
        productId,
        productName: item.product?.name,
        brand: item.product?.brand,
        slug: item.product?.slug,
        image: item.product?.productMedia[0]?.url || null,
        totalRevenue: 0,
        totalSold: 0,
        orderCount: 0,
      });
    }

    
    const data = productRevenue.get(productId)!;

    data.totalRevenue += revenue;
    data.totalSold += item.quantity;
    data.orderCount += 1;
  });

  const result = Array.from(productRevenue.values())
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, limit)
    .map((item) => ({
      ...item,
      totalRevenue: Math.round(item.totalRevenue * 100) / 100,
      averagePrice:
        Math.round((item.totalRevenue / item.totalSold) * 100) / 100,
    }));

  return result;
};
export const getLowStockProducts = async (
  storeId: string,
  threshold: number = 30,
) => {
  const lowStockProducts = await prisma.product.findMany({
    where: {
      storeId,
      variants: {
        some: {
          stock: { lte: threshold },
          isDefault: true,
        },
      },
    },
    select: {
      id: true,
      name: true,
      brand: true,
      slug: true,
      variants: true,
      productMedia: true,
    },
  });

  return lowStockProducts.map((product) => ({
    productId: product.id,
    productName: product.name,
    brand: product.brand,
    slug: product.slug,
    stock: product.variants[0]?.stock || 0,
    price: product.variants[0]?.price || 0,
    image: product.productMedia[0]?.url || null,
    status: product.variants[0]?.stock === 0 ? "OUT_OF_STOCK" : "LOW_STOCK",
  }));
};

export const getCategoryPerformance = async (storeId: string) => {
  const products = await prisma.product.findMany({
    where: { storeId },
    select: {
      id: true,
      categoryId: true,
      category: {
        select: { id: true, name: true, slug: true },
      },
      orderItems: {
        select: {
          quantity: true,
          price: true,
          order: {
            select: { paymentStatus: true },
          },
        },
      },
    },
  });

  const categoryData = new Map<string, any>();

  products.forEach((product) => {
    const categoryId = product.categoryId;
    const categoryName = product.category.name;

    if (!categoryData.has(categoryId)) {
      categoryData.set(categoryId, {
        categoryId,
        categoryName,
        categorySlug: product.category.slug,
        productCount: 0,
        totalSold: 0,
        totalRevenue: 0,
        orderCount: 0,
      });
    }

    const data = categoryData.get(categoryId)!;
    data.productCount += 1;

    product.orderItems.forEach((item) => {
      if (item.order.paymentStatus === "PAID") {
        data.totalSold += item.quantity;
        data.totalRevenue += item.price * item.quantity;
        data.orderCount += 1;
      }
    });
  });

  return Array.from(categoryData.values())
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .map((item) => ({
      ...item,
      totalRevenue: Math.round(item.totalRevenue * 100) / 100,
      averageOrderValue:
        item.orderCount > 0
          ? Math.round((item.totalRevenue / item.orderCount) * 100) / 100
          : 0,
    }));
};

// ==========================================
// CUSTOMER ANALYTICS (PHASE 5)
// ==========================================

export const getTopCustomers = async (storeId: string, limit: number = 10) => {
  const orders = await prisma.order.findMany({
    where: {
      items: {
        some: {
          product: { storeId },
        },
      },
      paymentStatus: "PAID",
    },
    select: {
      userId: true,
      totalAmount: true,
      createdAt: true,
    },
  });

  const customerData = new Map<string, any>();

  orders.forEach((order) => {
    if (!customerData.has(order.userId as string)) {
      customerData.set(order.userId as string, {
        userId: order.userId,
        totalSpent: 0,
        orderCount: 0,
        lastOrderDate: order.createdAt,
      });
    }

    const data = customerData.get(order.userId as string)!;
    data.totalSpent += order.totalAmount;
    data.orderCount += 1;
    if (order.createdAt > data.lastOrderDate) {
      data.lastOrderDate = order.createdAt;
    }
  });

  const customerIds = Array.from(customerData.keys());
  const users = await prisma.user.findMany({
    where: { id: { in: customerIds } },
    select: { id: true, name: true, email: true },
  });

  const usersMap = new Map(users.map((u) => [u.id, u]));

  const result = Array.from(customerData.values())
    .map((item) => ({
      ...item,
      name: usersMap.get(item.userId)?.name || "Unknown",
      email: usersMap.get(item.userId)?.email || "N/A",
      totalSpent: Math.round(item.totalSpent * 100) / 100,
      averageOrderValue:
        Math.round((item.totalSpent / item.orderCount) * 100) / 100,
      lastOrderDate: item.lastOrderDate.toISOString().split("T")[0],
    }))
    .sort((a, b) => b.totalSpent - a.totalSpent)
    .slice(0, limit);

  return result;
};

export const getCustomerRetention = async (storeId: string) => {
  const orders = await prisma.order.findMany({
    where: {
      items: {
        some: {
          product: { storeId },
        },
      },
      paymentStatus: "PAID",
    },
    select: {
      userId: true,
      createdAt: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  const monthlyData = new Map<
    string,
    { new: Set<string>; returning: Set<string> }
  >();
  const allTimeCustomers = new Set<string>();

  orders.forEach((order) => {
    const monthKey = `${order.createdAt.getFullYear()}-${String(
      order.createdAt.getMonth() + 1,
    ).padStart(2, "0")}`;

    if (!monthlyData.has(monthKey)) {
      monthlyData.set(monthKey, { new: new Set(), returning: new Set() });
    }

    const data = monthlyData.get(monthKey)!;

    if (allTimeCustomers.has(order.userId as string)) {
      data.returning.add(order.userId as string);
    } else {
      data.new.add(order.userId as string);
      allTimeCustomers.add(order.userId as string);
    }
  });

  const result = Array.from(monthlyData.entries())
    .map(([month, data]) => ({
      month,
      newCustomers: data.new.size,
      returningCustomers: data.returning.size,
      totalCustomers: data.new.size + data.returning.size,
      retentionRate:
        data.new.size + data.returning.size > 0
          ? Math.round(
              (data.returning.size / (data.new.size + data.returning.size)) *
                100 *
                100,
            ) / 100
          : 0,
    }))
    .sort((a, b) => b.month.localeCompare(a.month));

  return result;
};

export const getCustomerLifetimeValue = async (storeId: string) => {
  const orders = await prisma.order.findMany({
    where: {
      items: {
        some: {
          product: { storeId },
        },
      },
      paymentStatus: "PAID",
    },
    select: {
      userId: true,
      totalAmount: true,
    },
  });

  const customerSpend = new Map<string, number>();

  orders.forEach((order) => {
    const current = customerSpend.get(order.userId as string) || 0;
    customerSpend.set(order.userId as string, current + order.totalAmount);
  });

  const lifetimeValues = Array.from(customerSpend.values());
  const totalCustomers = lifetimeValues.length;
  const averageLTV =
    lifetimeValues.reduce((sum, val) => sum + val, 0) / totalCustomers;

  const sorted = lifetimeValues.sort((a, b) => b - a);
  const top10Percent = Math.ceil(totalCustomers * 0.1);
  const top10LTV =
    sorted.slice(0, top10Percent).reduce((sum, val) => sum + val, 0) /
    top10Percent;

  return {
    totalCustomers,
    averageLifetimeValue: Math.round(averageLTV * 100) / 100,
    top10PercentLTV: Math.round(top10LTV * 100) / 100,
    highestLTV: Math.round(sorted[0] * 100) / 100,
    lowestLTV: Math.round(sorted[sorted.length - 1] * 100) / 100,
  };
};

export const getRepeatPurchaseRate = async (storeId: string) => {
  const orders = await prisma.order.findMany({
    where: {
      items: {
        some: {
          product: { storeId },
        },
      },
      paymentStatus: "PAID",
    },
    select: {
      userId: true,
    },
  });

  const customerOrders = new Map<string, number>();

  orders.forEach((order) => {
    const count = customerOrders.get(order.userId as string) || 0;
    customerOrders.set(order.userId as string, count + 1);
  });

  const totalCustomers = customerOrders.size;
  const repeatCustomers = Array.from(customerOrders.values()).filter(
    (count) => count > 1,
  ).length;
  const oneTimeCustomers = totalCustomers - repeatCustomers;

  const repeatPurchaseRate =
    totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0;

  return {
    totalCustomers,
    getStoreById,
    repeatCustomers,
    oneTimeCustomers,
    repeatPurchaseRate: Math.round(repeatPurchaseRate * 100) / 100,
  };
};
