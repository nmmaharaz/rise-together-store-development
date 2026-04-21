import { Prisma, SubscriptionStatus, StoreStatus } from '@prisma/client';
import { prisma } from '../../../lib/prisma';
import { sendCancellationEmail } from '../jobs/subscriptionCron.job';
// ─────────────────────────────────────
// 1. GET ALL SUBSCRIPTIONS
// ─────────────────────────────────────
const getAllSubscriptions = async (query: {
  status?: string;
  planId?: string;
  search?: string;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}) => {
  const { status, planId, search, page, limit, sortBy, sortOrder } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.SubscriptionWhereInput = {};

  if (status) {
    where.status = status as SubscriptionStatus;
  }

  if (planId) {
    where.subscriptionPlanId = planId;
  }

  if (search) {
    where.OR = [
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
      { plan: { title: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const [subscriptions, total] = await Promise.all([
    prisma.subscription.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        status: true,
        startDate: true,
        endDate: true,
        createdAt: true,
        user: {
          select: { id: true, name: true, email: true },
        },
        plan: {
          select: { id: true, title: true, price: true, duration: true },
        },
        _count: {
          select: { payments: true },
        },
      },
    }),
    prisma.subscription.count({ where }),
  ]);

  return {
    subscriptions,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ─────────────────────────────────────
// 2. GET SUBSCRIPTION STATS
// ─────────────────────────────────────
const getSubscriptionStats = async () => {
  const [total, active, pending, expired, cancelled] = await Promise.all([
    prisma.subscription.count(),
    prisma.subscription.count({ where: { status: SubscriptionStatus.ACTIVE } }),
    prisma.subscription.count({ where: { status: SubscriptionStatus.PENDING } }),
    prisma.subscription.count({ where: { status: SubscriptionStatus.EXPIRED } }),
    prisma.subscription.count({ where: { status: SubscriptionStatus.CANCELLED } }),
  ]);

  // Total revenue from all subscription payments
  const revenueResult = await prisma.payment.aggregate({
    where: {
      subscriptionId: { not: null },
      paymentStatus: 'PAID',
    },
    _sum: { amount: true },
  });

  return {
    total,
    active,
    pending,
    expired,
    cancelled,
    totalRevenue: revenueResult._sum.amount || 0,
  };
};

// ─────────────────────────────────────
// 3. GET SINGLE SUBSCRIPTION
// ─────────────────────────────────────
const getSubscriptionById = async (id: string) => {
  const subscription = await prisma.subscription.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          stores: {
            select: { id: true, name: true, status: true },
            where: { isDeleted: false },
          },
        },
      },
      plan: {
        select: {
          id: true,
          title: true,
          price: true,
          duration: true,
          features: {
            select: { feature: true },
          },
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
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!subscription) {
    const error: any = new Error('Subscription not found');
    error.statusCode = 404;
    throw error;
  }

  return subscription;
};

// ─────────────────────────────────────
// 4. CHANGE SUBSCRIPTION PLAN
// ─────────────────────────────────────
const changePlan = async (id: string, planId: string, paymentMethod: string) => {
  const subscription = await prisma.subscription.findUnique({
    where: { id },
    include: { plan: true },
  });

  if (!subscription) {
    const error: any = new Error('Subscription not found');
    error.statusCode = 404;
    throw error;
  }

  if (subscription.status === SubscriptionStatus.CANCELLED) {
    const error: any = new Error('Cannot change plan of a cancelled subscription');
    error.statusCode = 400;
    throw error;
  }

  if (subscription.subscriptionPlanId === planId) {
    const error: any = new Error('User is already on this plan');
    error.statusCode = 400;
    throw error;
  }

  const newPlan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });

  if (!newPlan) {
    const error: any = new Error('Plan not found');
    error.statusCode = 404;
    throw error;
  }

  const now = new Date();
  const endDate = new Date(now);
  endDate.setMonth(endDate.getMonth() + newPlan.duration);

  // Update subscription and create payment in transaction
  const result = await prisma.$transaction(async (tx) => {
    // Update subscription
    const updatedSubscription = await tx.subscription.update({
      where: { id },
      data: {
        subscriptionPlanId: planId,
        startDate: now,
        endDate,
        status: SubscriptionStatus.ACTIVE,
      },
      include: {
        plan: { select: { id: true, title: true, price: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    });

    // Create payment record if plan has a price
    if (newPlan.price > 0) {
      await tx.payment.create({
        data: {
          userId: subscription.userId,
          subscriptionId: id,
          amount: newPlan.price,
          paymentMethod,
          paymentStatus: 'PAID',
          transactionId: `TXN-PLAN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          paidAt: now,
        },
      });
    }

    return updatedSubscription;
  });

  return result;
};

// ─────────────────────────────────────
// 5. CANCEL SUBSCRIPTION (7-day grace)
// ─────────────────────────────────────
const cancelSubscription = async (id: string) => {
  const subscription = await prisma.subscription.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          stores: {
            select: { name: true },
            where: { isDeleted: false },
            take: 1,
          },
        },
      },
    },
  });

  if (!subscription) {
    const error: any = new Error('Subscription not found');
    error.statusCode = 404;
    throw error;
  }

  if (subscription.status === SubscriptionStatus.CANCELLED) {
    const error: any = new Error('Subscription is already cancelled');
    error.statusCode = 400;
    throw error;
  }

  // Set endDate to 7 days from now (grace period)
  const graceEndDate = new Date();
  graceEndDate.setDate(graceEndDate.getDate() + 7);

  const updatedSubscription = await prisma.subscription.update({
    where: { id },
    data: {
      status: SubscriptionStatus.CANCELLED,
      endDate: graceEndDate,
    },
    include: {
      plan: { select: { id: true, title: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });

  // Send 1st email: Cancellation notice
  const storeName = subscription.user.stores[0]?.name || 'Your Store';
  await sendCancellationEmail(
    subscription.user.email,
    subscription.user.name || 'User',
    storeName,
    graceEndDate,
  );

  return {
    ...updatedSubscription,
    graceEndsAt: graceEndDate,
    message: 'Subscription cancelled. Store will be deactivated after 7 days.',
  };
};

// ─────────────────────────────────────
// 6. EXTEND SUBSCRIPTION
// ─────────────────────────────────────
const extendSubscription = async (id: string, days: number) => {
  const subscription = await prisma.subscription.findUnique({ where: { id } });

  if (!subscription) {
    const error: any = new Error('Subscription not found');
    error.statusCode = 404;
    throw error;
  }

  // If endDate is in the past, extend from now; otherwise extend from current endDate
  const baseDate = subscription.endDate && subscription.endDate > new Date()
    ? new Date(subscription.endDate)
    : new Date();

  const newEndDate = new Date(baseDate);
  newEndDate.setDate(newEndDate.getDate() + days);

  return await prisma.subscription.update({
    where: { id },
    data: {
      endDate: newEndDate,
      status: SubscriptionStatus.ACTIVE,
    },
    include: {
      plan: { select: { id: true, title: true, price: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });
};

export const SubscriptionService = {
  getAllSubscriptions,
  getSubscriptionStats,
  getSubscriptionById,
  changePlan,
  cancelSubscription,
  extendSubscription,
};