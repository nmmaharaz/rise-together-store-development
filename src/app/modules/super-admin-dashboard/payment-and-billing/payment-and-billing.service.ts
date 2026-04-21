import { Prisma } from '@prisma/client';
import { prisma } from '../../../lib/prisma';

// ─────────────────────────────────────
// 1. GET ALL PAYMENTS
// ─────────────────────────────────────
const getAllPayments = async (query: {
  paymentStatus?: string;
  paymentMethod?: string;
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
  minAmount?: number;
  maxAmount?: number;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}) => {
  const {
    paymentStatus, paymentMethod, search,
    dateFrom, dateTo, minAmount, maxAmount,
    page, limit, sortBy, sortOrder,
  } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.PaymentWhereInput = {};

  if (paymentStatus) {
    where.paymentStatus = paymentStatus;
  }

  if (paymentMethod) {
    where.paymentMethod = paymentMethod;
  }

  if (search) {
    where.OR = [
      { transactionId: { contains: search, mode: 'insensitive' } },
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
    ];
  }

  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt.gte = dateFrom;
    if (dateTo) where.createdAt.lte = dateTo;
  }

  if (minAmount !== undefined || maxAmount !== undefined) {
    where.amount = {};
    if (minAmount !== undefined) where.amount.gte = minAmount;
    if (maxAmount !== undefined) where.amount.lte = maxAmount;
  }

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        amount: true,
        paymentMethod: true,
        paymentStatus: true,
        transactionId: true,
        paidAt: true,
        createdAt: true,
        user: {
          select: { id: true, name: true, email: true },
        },
        subscription: {
          select: {
            id: true,
            plan: { select: { id: true, title: true } },
          },
        },
        order: {
          select: {
            id: true,
            status: true,
            store: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    payments,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ─────────────────────────────────────
// 2. GET PAYMENT STATS
// ─────────────────────────────────────
const getPaymentStats = async () => {
  const [totalCount, paid, unpaid, failed, refunded] = await Promise.all([
    prisma.payment.count(),
    prisma.payment.count({ where: { paymentStatus: 'PAID' } }),
    prisma.payment.count({ where: { paymentStatus: 'UNPAID' } }),
    prisma.payment.count({ where: { paymentStatus: 'FAILED' } }),
    prisma.payment.count({ where: { paymentStatus: 'REFUNDED' } }),
  ]);

  // Total amounts
  const [totalRevenue, refundedAmount] = await Promise.all([
    prisma.payment.aggregate({
      where: { paymentStatus: 'PAID' },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: { paymentStatus: 'REFUNDED' },
      _sum: { amount: true },
    }),
  ]);

  // This month revenue
  const thisMonthStart = new Date();
  thisMonthStart.setDate(1);
  thisMonthStart.setHours(0, 0, 0, 0);

  const thisMonthRevenue = await prisma.payment.aggregate({
    where: {
      paymentStatus: 'PAID',
      paidAt: { gte: thisMonthStart },
    },
    _sum: { amount: true },
  });

  // Last month revenue
  const lastMonthStart = new Date();
  lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
  lastMonthStart.setDate(1);
  lastMonthStart.setHours(0, 0, 0, 0);

  const lastMonthEnd = new Date();
  lastMonthEnd.setDate(1);
  lastMonthEnd.setHours(0, 0, 0, 0);

  const lastMonthRevenue = await prisma.payment.aggregate({
    where: {
      paymentStatus: 'PAID',
      paidAt: { gte: lastMonthStart, lt: lastMonthEnd },
    },
    _sum: { amount: true },
  });

  const thisMonthAmount = thisMonthRevenue._sum.amount || 0;
  const lastMonthAmount = lastMonthRevenue._sum.amount || 0;
  const growth = lastMonthAmount > 0
    ? Math.round(((thisMonthAmount - lastMonthAmount) / lastMonthAmount) * 100)
    : 0;

  return {
    totalCount,
    paid,
    unpaid,
    failed,
    refunded,
    totalRevenue: totalRevenue._sum.amount || 0,
    refundedAmount: refundedAmount._sum.amount || 0,
    thisMonthRevenue: thisMonthAmount,
    lastMonthRevenue: lastMonthAmount,
    growth,
  };
};

// ─────────────────────────────────────
// 3. GET SINGLE PAYMENT
// ─────────────────────────────────────
const getPaymentById = async (id: string) => {
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          userProfile: {
            select: { phone: true, address: true },
          },
        },
      },
      subscription: {
        select: {
          id: true,
          status: true,
          startDate: true,
          endDate: true,
          plan: {
            select: { id: true, title: true, price: true, duration: true },
          },
        },
      },
      order: {
        select: {
          id: true,
          status: true,
          paymentStatus: true,
          totalAmount: true,
          createdAt: true,
          store: { select: { id: true, name: true } },
          items: {
            select: {
              quantity: true,
              price: true,
              product: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  if (!payment) {
    const error: any = new Error('Payment not found');
    error.statusCode = 404;
    throw error;
  }

  return payment;
};

export const PaymentBillingService = {
  getAllPayments,
  getPaymentStats,
  getPaymentById,
};