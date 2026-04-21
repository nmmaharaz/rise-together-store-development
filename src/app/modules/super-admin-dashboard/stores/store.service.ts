import { Prisma, StoreStatus } from '@prisma/client';
import { prisma } from '../../../lib/prisma';
import { PatchStoreInput } from './store.validation';
import pLimit from "p-limit";

export const storeFullInclude = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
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
    select: {
      id: true,
      name: true,
    },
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
    select: {
      products: true,
      orders: true,
    },
  },
};

const attachSubscription = async (store: any) => {
  const subscription = await prisma.subscription.findFirst({
    where: {
      userId: store.userId,
      status: "ACTIVE",
    },
    include: {
      plan: {
        select: {
          id: true,
          title: true,
          price: true,
          duration: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return {
    ...store,
    subscription,
  };
};


// ─────────────────────────────────────
// 1. GET ALL STORES (with filters)
// ─────────────────────────────────────


const getStoreAnalytics = async (storeId: string) => {
  const now = new Date();
  const MONTHS = 6;

  // Build array of last 6 month ranges
  const monthRanges = Array.from({ length: MONTHS }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
    return {
      label: start.toLocaleString("default", { month: "short", year: "numeric" }),
      start,
      end,
    };
  }).reverse(); // oldest → newest

  // Run all queries in parallel
  const [
    totalRevenue,
    productCount,
    monthlyData,
  ] = await Promise.all([
    // Total revenue (PAID orders only)
    prisma.order.aggregate({
      where: { storeId, paymentStatus: "PAID" },
      _sum: { totalAmount: true },
    }),

    // Product count
    prisma.product.count({
      where: { storeId },
    }),

    // Monthly orders + cancellations + revenue per month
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
              status: "CANCELLED",
              createdAt: { gte: range.start, lte: range.end },
            },
          }),
          prisma.order.aggregate({
            where: {
              storeId,
              paymentStatus: "PAID",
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

  // Growth: compare current month vs previous month orders
  const currentMonth = monthlyData[monthlyData.length - 1];
  const previousMonth = monthlyData[monthlyData.length - 2];

  const orderGrowth =
    previousMonth.totalOrders === 0
      ? 100
      : Number(
          (
            ((currentMonth.totalOrders - previousMonth.totalOrders) /
              previousMonth.totalOrders) *
            100
          ).toFixed(1)
        );

  const revenueGrowth =
    previousMonth.revenue === 0
      ? 100
      : Number(
          (
            ((currentMonth.revenue - previousMonth.revenue) /
              previousMonth.revenue) *
            100
          ).toFixed(1)
        );

  return {
    totalRevenue: totalRevenue._sum.totalAmount ?? 0,
    productCount,
    orderGrowth,   // % change vs last month
    revenueGrowth, // % change vs last month
    monthly: monthlyData,
  };
};

const getAllStores = async (query: {
  status?: string;
  search?: string;
  categoryId?: string;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}) => {
  const { status, search, categoryId, page, limit, sortBy, sortOrder } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.StoreWhereInput = {};

  // Default: hide deleted unless explicitly requested
  if (status) {
    where.status = status as StoreStatus;
    if (status === 'DELETED') {
      where.isDeleted = true;
    } else {
      where.isDeleted = false;
    }
  } else {
    where.isDeleted = false;
  }

  // Search by store name, owner name, or owner email
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
    ];
  }

  // Filter by web category
  if (categoryId) {
    where.categoryId = categoryId;
  }

  const [stores, total] = await Promise.all([
    prisma.store.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        name: true,
        email: true,
        slug: true,
        logo: true,
        phone:true,
        address: true,
        subdomain: true,
        isActive: true,
        status: true,
        user: {
          select: { id: true, name: true, email: true },
        },
        category: {
          select: { id: true, name: true },
        },
        _count: {
          select: { orders: true },
        },
      },
    }),
    prisma.store.count({ where }),
  ]);

const concurrencyLimit = pLimit(3);

const storesWithAnalytics = await Promise.all(
  stores.map((store) =>
    concurrencyLimit(async () => ({
      ...store,
      analytics: await getStoreAnalytics(store.id),
    }))
  )
);

  return {
    stores: storesWithAnalytics,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ─────────────────────────────────────
// 2. GET STORE STATS
// ─────────────────────────────────────


type StoreAnalytics = {
  totalRevenue: number;
  totalOrders: number;
};

// ✅ Mirrors the select exactly — stays in sync with Prisma's generated types
const storeSelect = {
  id: true,
  name: true,
  description: true,
  businessId: true,
  address: true,
  phone: true,
  slug: true,
  logo: true,
  email: true,
  status: true,
  isActive: true,
} satisfies Prisma.StoreSelect;

type StoreWithAnalytics = Prisma.StoreGetPayload<{ select: typeof storeSelect }> & {
  analytics: StoreAnalytics;
};

type StoreStatsResult = {
  stores: StoreWithAnalytics[];
  total: number;
  approved: number;
  pending: number;
  suspended: number;
  deleted: number;
};

const getStats = async (storeId: string): Promise<StoreAnalytics> => {
  const [totalRevenue, totalOrders] = await Promise.all([
    prisma.order.aggregate({
      where: { storeId, paymentStatus: "PAID" },
      _sum: { totalAmount: true },
    }),
    prisma.order.count({
      where: { storeId },
    }),
  ]);

  return {
    totalRevenue: totalRevenue._sum.totalAmount ?? 0,
    totalOrders,
  };
};

const getStoreStats = async (): Promise<StoreStatsResult> => {
  const [total, approved, pending, suspended, deleted] = await Promise.all([
    prisma.store.count({ where: { isDeleted: false } }),
    prisma.store.count({ where: { status: StoreStatus.APPROVED, isDeleted: false } }),
    prisma.store.count({ where: { status: StoreStatus.PENDING, isDeleted: false } }),
    prisma.store.count({ where: { status: StoreStatus.SUSPENDED, isDeleted: false } }),
    prisma.store.count({ where: { isDeleted: true } }),
  ]);

  const stores = await prisma.store.findMany({
    where: { isDeleted: false },
    select: storeSelect, // ✅ Reuse the constant
  });

  const storesWithAnalytics = await Promise.all(
    stores.map(async (store) => ({
      ...store,
      analytics: await getStats(store.id),
    }))
  );

  return { stores: storesWithAnalytics, total, approved, pending, suspended, deleted };
};

// ─────────────────────────────────────
// 3. GET SINGLE STORE BY ID
// ─────────────────────────────────────
const getStoreById = async (id: string) => {
  const store = await prisma.store.findUnique({
    where: { id },
    include: storeFullInclude,
  });

  if (!store) {
    const error: any = new Error("Store not found");
    error.statusCode = 404;
    throw error;
  }

  return await attachSubscription(store);
};

// ─────────────────────────────────────
// 4. SUSPEND STORE
// ─────────────────────────────────────
const suspendStore = async (id: string) => {
  const store = await prisma.store.findUnique({ where: { id } });

  if (!store) {
    const error: any = new Error('Store not found');
    error.statusCode = 404;
    throw error;
  }

  if (store.isDeleted) {
    const error: any = new Error('Cannot suspend a deleted store');
    error.statusCode = 400;
    throw error;
  }

  if (store.status === StoreStatus.SUSPENDED) {
    const error: any = new Error('Store is already suspended');
    error.statusCode = 400;
    throw error;
  }

  return await prisma.store.update({
    where: { id },
    data: {
      status: StoreStatus.SUSPENDED,
      isActive: false,
    },
  });
};

// ─────────────────────────────────────
// 5. UNSUSPEND STORE
// ─────────────────────────────────────
const unsuspendStore = async (id: string) => {
  const store = await prisma.store.findUnique({ where: { id } });

  if (!store) {
    const error: any = new Error('Store not found');
    error.statusCode = 404;
    throw error;
  }

  if (store.status !== StoreStatus.SUSPENDED) {
    const error: any = new Error('Store is not suspended');
    error.statusCode = 400;
    throw error;
  }

  return await prisma.store.update({
    where: { id },
    data: {
      status: StoreStatus.APPROVED,
      isActive: true,
    },
  });
};

// ─────────────────────────────────────
// 6. SOFT DELETE STORE
// ─────────────────────────────────────
const softDeleteStore = async (id: string) => {
  const store = await prisma.store.findUnique({ where: { id } });

  if (!store) {
    const error: any = new Error('Store not found');
    error.statusCode = 404;
    throw error;
  }

  if (store.isDeleted) {
    const error: any = new Error('Store is already deleted');
    error.statusCode = 400;
    throw error;
  }

  return await prisma.store.update({
    where: { id },
    data: {
      status: StoreStatus.DELETED,
      isActive: false,
      isDeleted: true,
    },
  });
};

// patch sotre  
const patchStore = async (storeId: string, body: PatchStoreInput) => {
  const existing = await prisma.store.findFirst({
    where: { id: storeId, isDeleted: false },
  });

  if (!existing) throw new Error("Store not found");

  if (body.slug && body.slug !== existing.slug) {
    const slugTaken = await prisma.store.findFirst({
      where: {
        slug: body.slug,
        id: { not: storeId },
      },
    });

    if (slugTaken) throw new Error("Slug is already in use");
  }

  const { categoryId, ...scalarFields } = body;

  const updated = await prisma.store.update({
    where: { id: storeId },
    data: {
      ...scalarFields,
      ...(categoryId && {
        category: {
          connect: { id: categoryId },
        },
      }),
    },
    include: storeFullInclude,
  });

  return await attachSubscription(updated);
};

export const StoreManagementService = {
  getAllStores,
  getStoreStats,
  getStoreById,
  suspendStore,
  unsuspendStore,
  softDeleteStore,
  patchStore,
};