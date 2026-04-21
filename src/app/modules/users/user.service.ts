import { prisma } from "../../lib/prisma";

import {
  AssignRolePermissionsInput,
  UpdateUserPermissionInput,
  UserPermissionParam,
} from "./users.validation";

export async function assignRolePermissionsService(
  data: AssignRolePermissionsInput,
) {
  const { userId, roleId, permissions } = data;

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId },
      data: { roleId },
      include: { role: true },
    });

    await tx.userPermission.deleteMany({
      where: { userId },
    });

    for (const p of permissions) {
      await tx.userPermission.create({
        data: {
          userId,
          permissionId: p.permissionId,
          allowed: p.allowed ?? true,
        },
      });
    }

    const userPermissions = await tx.userPermission.findMany({
      where: { userId },
      include: { permission: true },
    });

    return { user, userPermissions };
  });

  return {
    success: true,
    message: "Role and permissions assigned successfully",
    data: {
      userId: result.user.id,
      role: {
        id: result.user.role.id,
        name: result.user.role.name,
      },
      permissions: result.userPermissions.map((p) => ({
        id: p.permission.id,
        name: p.permission.name,
        hasPermission: p.allowed,
      })),
    },
  };
}

/**
 * Toggle single permission for a user
 */
export async function updateUserPermission(
  params: UserPermissionParam,
  data: UpdateUserPermissionInput,
) {
  const { userId, permissionId } = params;

  const updated = await prisma.userPermission.update({
    where: {
      userId_permissionId: { userId, permissionId },
    },
    data: { allowed: data.allowed },
    include: { permission: true },
  });

  return {
    success: true,
    message: `Permission '${updated.permission.name}' updated successfully`,
    data: {
      userId: updated.userId,
      permissionId: updated.permissionId,
      name: updated.permission.name,
      allowed: updated.allowed,
    },
  };
}

/**
 * Get all users
 */
export async function getAllUsersService() {
  return prisma.user.findMany({
    include: {
      role: true,
      userPermissions: {
        include: { permission: true },
      },
    },
  });
}

/**
 * Get single user
 */
export async function getUserByIdService(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: true,
      userPermissions: {
        include: { permission: true },
      },
    },
  });
}

/**
 * Update user
 */
// export async function updateUserService(
//   userId: string,
//   data: UpdateUserInput,
// ) {
//   if (data.password) {
//     data.password = await bcrypt.hash(data.password, 10);
//   }

//   return prisma.user.update({
//     where: { id: userId },
//     data,
//     include: {
//       role: true,
//     },
//   });
// }

/**
 * Delete user
 */
export async function deleteUser(userId: string) {
  return prisma.$transaction(async (tx) => {
    await tx.userPermission.deleteMany({
      where: { userId },
    });

    await tx.user.delete({
      where: { id: userId },
    });
  });
}
