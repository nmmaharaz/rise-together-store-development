import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";
import httpStatus from "http-status";

/**
 * Assign single permission to role
 */
export const assignPermissionToRole = async (
  roleId: string,
  permissionId: string,
  allowed: boolean = true,
) => {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) {
    throw new ApiError(httpStatus.NOT_FOUND, "Role not found");
  }

  const permission = await prisma.permission.findUnique({
    where: { id: permissionId },
  });

  if (!permission) {
    throw new ApiError(httpStatus.NOT_FOUND, "Permission not found");
  }

  return prisma.rolePermission.upsert({
    where: {
      roleId_permissionId: {
        roleId,
        permissionId,
      },
    },
    update: { allowed },
    create: {
      roleId,
      permissionId,
      allowed,
    },
  });
};

/**
 * Assign multiple permissions to role (BULK)
 */
export const assignMultiplePermissionsToRole = async (
  roleId: string,
  permissions: { permissionId: string; allowed: boolean }[],
) => {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) {
    throw new ApiError(httpStatus.NOT_FOUND, "Role not found");
  }

  return prisma.$transaction(
    permissions.map((p) =>
      prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId,
            permissionId: p.permissionId,
          },
        },
        update: { allowed: p.allowed },
        create: {
          roleId,
          permissionId: p.permissionId,
          allowed: p.allowed,
        },
      }),
    ),
  );
};

/**
 * Get all permissions of a role
 */
export const getRolePermissions = async (roleId: string) => {
  const role = await prisma.role.findUnique({
    where: { id: roleId },
    include: {
      rolePermissions: {
        include: {
          permission: true,
        },
      },
    },
  });

  if (!role) {
    throw new ApiError(httpStatus.NOT_FOUND, "Role not found");
  }

  return role.rolePermissions;
};

/**
 * Update permission allowed flag
 */
export const updateRolePermission = async (
  roleId: string,
  permissionId: string,
  allowed: boolean,
) => {
  return prisma.rolePermission.update({
    where: {
      roleId_permissionId: {
        roleId,
        permissionId,
      },
    },
    data: { allowed },
  });
};

/**
 * Remove permission from role
 */
export const removePermissionFromRole = async (
  roleId: string,
  permissionId: string,
) => {
  await prisma.rolePermission.delete({
    where: {
      roleId_permissionId: {
        roleId,
        permissionId,
      },
    },
  });

  return { message: "Permission removed successfully" };
};
