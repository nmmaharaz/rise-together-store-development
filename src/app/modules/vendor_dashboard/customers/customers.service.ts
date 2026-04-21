
import { prisma } from "../../../lib/prisma";
import { Prisma } from '@prisma/client';

export const buildCustomerQuery = ({
  storeId,
  search,
}: {
  storeId: string;
  search?: string;
}) => {
  return {
    AND: [
      {
        orders: {
          some: {
            storeId: storeId,
          },
        },
      },
      search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                email: {
                  contains: search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
            ],
          }
        : {},
    ],
  };
};

/*
| Get All Customers
*/

export const getAllCustomers = async ({
  storeId,
  search,
  limit,
  offset,
  sort,
}: {
  storeId: string;
  search?: string;
  limit: number;
  offset: number;
  sort?: string;
}) => {
  const where = buildCustomerQuery({ storeId, search });

  const customers = await prisma.user.findMany({
    where,

    include: {
      orders: {
        select: {
          totalAmount: true,
          createdAt: true,
        },
      },
    },

    take: limit,
    skip: offset,

    orderBy: {
      createdAt: "desc",
    },
  });

  const total = await prisma.user.count({ where });

  return {
    data: customers,
    meta: {
      total,
      limit,
      offset,
    },
  };
};

/*
| New Customers (Last 7 Days)
*/

export const getNewCustomers = async (storeId: string) => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  return prisma.user.findMany({
    where: {
      customerStoreId: storeId,
      createdAt: {
        gte: sevenDaysAgo,
      },
      isDeleted: false,
    },
  });
};

/*
| Blocked Customers
*/

export const getBlockedCustomers = async (storeId: string) => {
  return prisma.user.findMany({
    where: {
      customerStoreId: storeId,
      isActive: false,
      isDeleted: false,
    },
  });
};

/*
| Inactive Customers (30+ days)
*/

export const getInactiveCustomers = async (storeId: string) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  return prisma.user.findMany({
    where: {
      customerStoreId: storeId,
      lastActive: {
        lt: thirtyDaysAgo,
      },
      isDeleted: false,
    },
  });
};

/*
| Top Buyers
*/

export const getTopBuyers = async (storeId: string) => {
  const customers = await prisma.user.findMany({
    where: {
      customerStoreId: storeId,
      isDeleted: false,
    },

    include: {
      orders: {
        select: {
          totalAmount: true,
        },
      },
    },
  });

  const result = customers
    .map((customer) => {
      const totalSpent = customer.orders.reduce(
        (sum, order) => sum + order.totalAmount,
        0
      );

      return {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        totalSpent,
      };
    })
    .sort((a, b) => b.totalSpent - a.totalSpent);

  return result;
};

/*
|--------------------------------------------------------------------------
| Most Active Customers (Orders in last 30 days)
|--------------------------------------------------------------------------
*/

export const getMostActiveCustomers = async (storeId: string) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const customers = await prisma.user.findMany({
    where: {
      customerStoreId: storeId,
      isDeleted: false,
    },

    include: {
      orders: {
        where: {
          createdAt: {
            gte: thirtyDaysAgo,
          },
        },
      },
    },
  });

  const result = customers
    .map((customer) => ({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      orderCount: customer.orders.length,
    }))
    .sort((a, b) => b.orderCount - a.orderCount);

  return result;
};

/*
| Customer Details
*/

export const getCustomerDetails = async (customerId: string) => {
  const customer = await prisma.user.findUnique({
    where: { id: customerId },

    include: {
      orders: true,
    },
  });

  const ordersCount = customer?.orders.length || 0;

  const totalSpent =
    customer?.orders.reduce(
      (sum, order) => sum + order.totalAmount,
      0
    ) || 0;

  const lastOrderDate =
    customer?.orders.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    )[0]?.createdAt || null;

  return {
    id: customer?.id,
    name: customer?.name,
    email: customer?.email,
    ordersCount,
    totalSpent,
    lastOrderDate,
  };
};

/*
| Customer Order History
*/

export const getCustomerOrders = async (
  customerId: string,
  storeId: string,
  limit: number,
  offset: number
) => {
  return prisma.order.findMany({
    where: {
      userId: customerId,
      storeId,
    },

    take: limit,
    skip: offset,

    orderBy: {
      createdAt: "desc",
    },
  });
};

/*
| Customer Activity
*/

export const getCustomerActivity = async (customerId: string) => {
  const customer = await prisma.user.findUnique({
    where: { id: customerId },

    include: {
      _count: {
        select: {
          wishlistItems: true,
          orders: true,
        },
      },

      cart: {
        include: {
          _count: {
            select: {
              items: true,
            },
          },
        },
      },
    },
  });

  return {
    lastActive: customer?.lastActive,
    wishlistCount: customer?._count.wishlistItems,
    cartItems: customer?.cart?._count.items || 0,
    totalOrders: customer?._count.orders,
  };
};
