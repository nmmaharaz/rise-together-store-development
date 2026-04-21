// ============================================
// FILE: src/modules/admin_dashboard/overview/overview.service.ts
// PURPOSE: Admin overview dashboard business logic
// ============================================

import { prisma } from '../../../lib/prisma';
import { StoreStatus, SubscriptionStatus } from '@prisma/client'; // ← import it


/**
 * Get main dashboard metrics (4 cards at top)
 */
export const getMainMetrics = async () => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

  // 1. Total Subscription Revenue (this month)
  const thisMonthPayments = await prisma.payment.aggregate({
    where: {
      subscriptionId: { not: null },
      paymentStatus: 'PAID',
      paidAt: { gte: startOfMonth },
    },
    _sum: { amount: true },
  });

  const lastMonthPayments = await prisma.payment.aggregate({
    where: {
      subscriptionId: { not: null },
      paymentStatus: 'PAID',
      paidAt: { gte: startOfLastMonth, lte: endOfLastMonth },
    },
    _sum: { amount: true },
  });

  const thisMonthRevenue = thisMonthPayments._sum.amount || 0;
  const lastMonthRevenue = lastMonthPayments._sum.amount || 0;
  const revenueGrowth = lastMonthRevenue > 0 
    ? Math.round(((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 * 100) / 100
    : 0;

  // 2. Active Stores
  const activeStores = await prisma.store.count({
    where: { status: StoreStatus.APPROVED, isActive: true },
  });

  // 3. Pending Approvals
  const pendingStores = await prisma.store.count({
    where: { status: StoreStatus.PENDING },
  });

  // 4. Total Orders (this month)
  const thisMonthOrders = await prisma.order.count({
    where: { createdAt: { gte: startOfMonth } },
  });

  const lastMonthOrders = await prisma.order.count({
    where: { createdAt: { gte: startOfLastMonth, lte: endOfLastMonth } },
  });

  const orderGrowth = lastMonthOrders > 0
    ? Math.round(((thisMonthOrders - lastMonthOrders) / lastMonthOrders) * 100 * 100) / 100
    : 0;

  return {
    subscriptionRevenue: {
      thisMonth: thisMonthRevenue,
      lastMonth: lastMonthRevenue,
      growth: revenueGrowth,
    },
    activeStores: {
      count: activeStores,
    },
    pendingApprovals: {
      count: pendingStores,
    },
    orders: {
      thisMonth: thisMonthOrders,
      lastMonth: lastMonthOrders,
      growth: orderGrowth,
    },
  };
};

/**
 * Get revenue breakdown by subscription plan
 */
export const getRevenueBreakdown = async () => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Get all active subscriptions
  const activeSubscriptions = await prisma.subscription.findMany({
    where: {
      status: SubscriptionStatus.ACTIVE,
      endDate: { gte: now },
    },
    include: {
      plan: {
        select: {
          title: true,
          price: true,
        },
      },
    },
  });

  // Group by plan
  const planRevenue = activeSubscriptions.reduce((acc, sub) => {
    const planName = sub.plan.title;
    if (!acc[planName]) {
      acc[planName] = {
        plan: planName,
        subscribers: 0,
        monthlyRevenue: 0,
      };
    }
    acc[planName].subscribers += 1;
    acc[planName].monthlyRevenue += sub.plan.price;
    return acc;
  }, {} as Record<string, any>);

  return Object.values(planRevenue).sort((a: any, b: any) => b.monthlyRevenue - a.monthlyRevenue);
};

/**
 * Get store statistics by status
 */
export const getStoreStats = async () => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [total, active, pending, suspended, newThisMonth] = await Promise.all([
    prisma.store.count(),
    prisma.store.count({ where: { status: StoreStatus.APPROVED } }),
    prisma.store.count({ where: { status: StoreStatus.PENDING } }),
    prisma.store.count({ where: { status: StoreStatus.SUSPENDED } }),
    prisma.store.count({ where: { createdAt: { gte: startOfMonth } } }),
  ]);

  return {
    total,
    active,
    pending,
    suspended,
    newThisMonth,
  };
};

/**
 * Get pending stores for approval
 */
export const getPendingStores = async (limit: number = 5) => {
  const stores = await prisma.store.findMany({
    where: { status: StoreStatus.PENDING },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      category: {
        select: {
          name: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return stores.map(store => ({
    storeId: store.id,
    storeName: store.name,
    storeSlug: store.slug,
    description: store.description,
    category: store.category.name,
    owner: {
      id: store.user.id,
      name: store.user.name,
      email: store.user.email,
    },
    createdAt: store.createdAt,
  }));
};

/**
 * Get subscription statistics
 */
export const getSubscriptionStats = async () => {
  const now = new Date();
  const sevenDaysFromNow = new Date(now);
  sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

  // Active subscriptions by plan
  const activeByPlan = await prisma.subscription.groupBy({
    by: ['subscriptionPlanId'],
    where: {
      status: SubscriptionStatus.ACTIVE,
      endDate: { gte: now },
    },
    _count: true,
  });

  const planIds = activeByPlan.map(s => s.subscriptionPlanId);
  const plans = await prisma.subscriptionPlan.findMany({
    where: { id: { in: planIds } },
    select: { id: true, title: true, price: true },
  });

  const planMap = new Map(plans.map(p => [p.id, p]));

  const subscriptionsByPlan = activeByPlan.map(item => {
    const plan = planMap.get(item.subscriptionPlanId);
    return {
      plan: plan?.title || 'Unknown',
      price: plan?.price || 0,
      count: item._count,
      monthlyRevenue: (plan?.price || 0) * item._count,
    };
  }).sort((a, b) => b.monthlyRevenue - a.monthlyRevenue);

  // Expiring soon (next 7 days)
  const expiringSoon = await prisma.subscription.count({
    where: {
      status: SubscriptionStatus.ACTIVE,
      endDate: {
        gte: now,
        lte: sevenDaysFromNow,
      },
    },
  });

  // Expired (past endDate)
  const expired = await prisma.subscription.count({
    where: {
      endDate: { lt: now },
      status: SubscriptionStatus.EXPIRED, // Still marked active but expired
    },
  });

  return {
    byPlan: subscriptionsByPlan,
    expiringSoon,
    expired,
  };
};

/**
 * Get recent subscription payments
 */
export const getRecentPayments = async (limit: number = 5) => {
  const payments = await prisma.payment.findMany({
    where: {
      subscriptionId: { not: null },
    },
    select: {
      id: true,
      amount: true,
      paymentMethod: true,
      paymentStatus: true,
      paidAt: true,
      user: {
        select: {
          name: true,
          email: true,
        },
      },
      subscription: {
        select: {
          plan: {
            select: {
              title: true,
            },
          },
        },
      },
    },
    orderBy: { paidAt: 'desc' },
    take: limit,
  });

  return payments.map(payment => ({
    paymentId: payment.id,
    amount: payment.amount,
    paymentMethod: payment.paymentMethod,
    status: payment.paymentStatus,
    paidAt: payment.paidAt,
    user: payment.user.name,
    email: payment.user.email,
    plan: payment.subscription?.plan?.title || 'N/A',
  }));
};

/**
 * Get quick stats (users, products, orders)
 */
export const getQuickStats = async () => {
  const [totalUsers, totalVendors, totalCustomers, totalProducts, totalOrders] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: { name: 'VENDOR' } } }),
    prisma.user.count({ where: { role: { name: 'CUSTOMER' } } }),
    prisma.product.count({ where: { isDeleted: false } }),
    prisma.order.count(),
  ]);

  return {
    users: {
      total: totalUsers,
      vendors: totalVendors,
      customers: totalCustomers,
    },
    products: totalProducts,
    orders: totalOrders,
  };
};

/**
 * Get complete overview (all data in one call)
 */
export const getCompleteOverview = async () => {
  const [
    mainMetrics,
    revenueBreakdown,
    storeStats,
    pendingStores,
    subscriptionStats,
    recentPayments,
    quickStats,
  ] = await Promise.all([
    getMainMetrics(),
    getRevenueBreakdown(),
    getStoreStats(),
    getPendingStores(),
    getSubscriptionStats(),
    getRecentPayments(),
    getQuickStats(),
  ]);

  return {
    mainMetrics,
    revenue: {
      breakdown: revenueBreakdown,
    },
    stores: {
      stats: storeStats,
      pendingApprovals: pendingStores,
    },
    subscriptions: subscriptionStats,
    recentActivity: {
      payments: recentPayments,
    },
    quickStats,
  };
};