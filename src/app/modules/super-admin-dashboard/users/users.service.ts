import { Prisma, StoreStatus } from "@prisma/client";
import { prisma } from "../../../lib/prisma";

// ═══════════════════════════════════════
//  USER SERVICES
// ═══════════════════════════════════════

// ─────────────────────────────────────
// 1. GET ALL USERS
// ─────────────────────────────────────
const getAllUsers = async (query: {
  role?: string;
  status?: string;
  search?: string;
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
}) => {
  const { role, status, search, page, limit, sortBy, sortOrder } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.UserWhereInput = {};

  if (role) {
    where.role = { name: role.toUpperCase() };
  }

  if (status) {
    where.isActive = status === "active";
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
        role: {
          select: { id: true, name: true },
        },
        stores: {
          select: { id: true, name: true, status: true },
          where: { isDeleted: false },
        },
        _count: {
          select: { orders: true },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ─────────────────────────────────────
// 2. GET USER STATS
// ─────────────────────────────────────
const getUserStats = async () => {
  const [total, active, inactive] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: false } }),
  ]);

  // Dynamic role counts
  const roles = await prisma.role.findMany({
    select: {
      name: true,
      _count: { select: { users: true } },
    },
  });

  const roleCounts: Record<string, number> = {};
  for (const role of roles) {
    roleCounts[role.name.toLowerCase()] = role._count.users;
  }

  return { total, active, inactive, ...roleCounts };
};

// ─────────────────────────────────────
// 3. GET SINGLE USER BY ID
// ─────────────────────────────────────
const getUserById = async (id: string) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
      role: {
        select: { id: true, name: true },
      },
      userProfile: {
        select: {
          phone: true,
          avatar: true,
          address: true,
          city: true,
          country: true,
          firstName: true,
          lastName: true,
        },
      },
      userPermissions: {
        select: {
          allowed: true,
          permission: {
            select: { id: true, name: true },
          },
        },
      },
      stores: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: { products: true, orders: true },
          },
        },
        where: { isDeleted: false },
      },
      subscriptions: {
        select: {
          id: true,
          status: true,
          startDate: true,
          endDate: true,
          plan: {
            select: { id: true, title: true, price: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      _count: {
        select: { orders: true, payments: true },
      },
    },
  });

  if (!user) {
    const error: any = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  return user;
};

// ─────────────────────────────────────
// 4. ACTIVATE USER
// ─────────────────────────────────────
const activateUser = async (id: string) => {
  const user = await prisma.user.findUnique({
    where: { id },
    include: { role: true },
  });

  if (!user) {
    const error: any = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  if (user.isActive) {
    const error: any = new Error("User is already active");
    error.statusCode = 400;
    throw error;
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: { isActive: true },
    select: { id: true, name: true, email: true, isActive: true },
  });

  if (user.role.name === "VENDOR") {
    await prisma.store.updateMany({
      where: {
        userId: id,
        isDeleted: false,
        status: StoreStatus.SUSPENDED,
      },
      data: {
        status: StoreStatus.APPROVED,
        isActive: true,
      },
    });
  }

  return updatedUser;
};

// ─────────────────────────────────────
// 5. DEACTIVATE USER
// ─────────────────────────────────────
const deactivateUser = async (id: string) => {
  const user = await prisma.user.findUnique({
    where: { id },
    include: { role: true },
  });

  if (!user) {
    const error: any = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  if (!user.isActive) {
    const error: any = new Error("User is already inactive");
    error.statusCode = 400;
    throw error;
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: { isActive: false },
    select: { id: true, name: true, email: true, isActive: true },
  });

  if (user.role.name === "VENDOR") {
    await prisma.store.updateMany({
      where: {
        userId: id,
        isDeleted: false,
        status: { not: StoreStatus.DELETED },
      },
      data: {
        status: StoreStatus.SUSPENDED,
        isActive: false,
      },
    });
  }

  return updatedUser;
};

// ─────────────────────────────────────
// 6. CHANGE USER ROLE
// ─────────────────────────────────────
const changeUserRole = async (id: string, roleName: string) => {
  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) {
    const error: any = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  const role = await prisma.role.findUnique({ where: { name: roleName } });

  if (!role) {
    const error: any = new Error(
      `Role "${roleName}" not found. Create it first.`,
    );
    error.statusCode = 404;
    throw error;
  }

  if (user.roleId === role.id) {
    const error: any = new Error(`User already has the ${role.name} role`);
    error.statusCode = 400;
    throw error;
  }

  return await prisma.user.update({
    where: { id },
    data: { roleId: role.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: { select: { id: true, name: true } },
    },
  });
};

// ═══════════════════════════════════════
//  PERMISSION SERVICES
// ═══════════════════════════════════════

// ─────────────────────────────────────
// 15. ASSIGN PERMISSIONS TO USER
// ─────────────────────────────────────
const assignPermissions = async (userId: string, permissionIds: string[]) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    const error: any = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  // Verify all permissions exist
  const permissions = await prisma.permission.findMany({
    where: { id: { in: permissionIds } },
  });

  if (permissions.length !== permissionIds.length) {
    const error: any = new Error("One or more permission IDs are invalid");
    error.statusCode = 400;
    throw error;
  }

  // Upsert each permission (skip if already assigned)
  const results = [];
  for (const permissionId of permissionIds) {
    const result = await prisma.userPermission.upsert({
      where: {
        userId_permissionId: { userId, permissionId },
      },
      update: { allowed: true },
      create: {
        userId,
        permissionId,
        allowed: true,
      },
      select: {
        allowed: true,
        permission: {
          select: { id: true, name: true },
        },
      },
    });
    results.push(result);
  }

  return results;
};

// ─────────────────────────────────────
// 16. REMOVE PERMISSION FROM USER
// ─────────────────────────────────────
const removePermission = async (userId: string, permissionId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    const error: any = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  const existing = await prisma.userPermission.findUnique({
    where: {
      userId_permissionId: { userId, permissionId },
    },
  });

  if (!existing) {
    const error: any = new Error("Permission not assigned to this user");
    error.statusCode = 400;
    throw error;
  }

  await prisma.userPermission.delete({
    where: {
      userId_permissionId: { userId, permissionId },
    },
  });

  return { message: "Permission removed successfully" };
};

export const UserManagementService = {
  // Users
  getAllUsers,
  getUserStats,
  getUserById,
  activateUser,
  deactivateUser,
  changeUserRole,
  // Permissions
  assignPermissions,
  removePermission,
};
