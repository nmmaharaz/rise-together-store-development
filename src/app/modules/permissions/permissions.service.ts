import { prisma } from "../../lib/prisma";
import {
  CreatePermissionInput,
  UpdatePermissionInput,
} from "./permissions.types";
import { RolePermissionType } from "@prisma/client";

export class PermissionsService {
  /* =========================
     CREATE
     ========================= */
  static async create(data: CreatePermissionInput) {
    const { name, type, roleNames } = data;

    return prisma.$transaction(async (tx) => {
      // 1️⃣ Create permission
      const permission = await tx.permission.create({
        data: { name, type },
      });

      // 2️⃣ Attach to roles if provided
      if (roleNames && roleNames.length > 0) {
        const roles = await tx.role.findMany({
          where: { name: { in: roleNames } },
        });

        await tx.rolePermission.createMany({
          data: roles.map((role) => ({
            roleId: role.id,
            permissionId: permission.id,
            allowed: true,
          })),
        });
      }

      return permission;
    });
  }

  /* =========================
     READ ALL (FILTERED)
     ========================= */
  static async findAll(currentUserType: RolePermissionType) {
    return prisma.permission.findMany({
      where:
        currentUserType === RolePermissionType.VENDOR
          ? { type: RolePermissionType.VENDOR }
          : undefined,
      include: {
        rolePermissions: true,
      },
    });
  }

  /* =========================
     READ ONE
     ========================= */
  static async findById(id: string, currentUserType: RolePermissionType) {
    const permission = await prisma.permission.findUnique({
      where: { id },
      include: {
        rolePermissions: true,
      },
    });

    if (!permission) return null;

    // 🚫 Vendor cannot access ADMIN permission
    if (
      currentUserType === RolePermissionType.VENDOR &&
      permission.type !== RolePermissionType.VENDOR
    ) {
      throw new Error("Unauthorized to access this permission");
    }

    return permission;
  }

  /* =========================
     UPDATE
     ========================= */
  static async update(
    id: string,
    data: UpdatePermissionInput,
    currentUserType: RolePermissionType,
  ) {
    const existingPermission = await prisma.permission.findUnique({
      where: { id },
    });

    if (!existingPermission) {
      throw new Error("Permission not found");
    }

    // 🚫 Vendor cannot update ADMIN permission
    if (
      currentUserType === RolePermissionType.VENDOR &&
      existingPermission.type !== RolePermissionType.VENDOR
    ) {
      throw new Error("Unauthorized to update this permission");
    }

    return prisma.$transaction(async (tx) => {
      const permission = await tx.permission.update({
        where: { id },
        data: {
          ...(data.name && { name: data.name }),
        },
      });

      if (data.roleNames) {
        const roles = await tx.role.findMany({
          where: { name: { in: data.roleNames } },
        });

        await tx.rolePermission.deleteMany({
          where: { permissionId: id },
        });

        await tx.rolePermission.createMany({
          data: roles.map((role) => ({
            roleId: role.id,
            permissionId: id,
            allowed: true,
          })),
        });
      }

      return permission;
    });
  }

  /* =========================
     DELETE
     ========================= */
  static async delete(id: string, currentUserType: RolePermissionType) {
    const existingPermission = await prisma.permission.findUnique({
      where: { id },
    });

    if (!existingPermission) {
      throw new Error("Permission not found");
    }

    if (
      currentUserType === RolePermissionType.VENDOR &&
      existingPermission.type !== RolePermissionType.VENDOR
    ) {
      throw new Error("Unauthorized to delete this permission");
    }

    await prisma.rolePermission.deleteMany({
      where: { permissionId: id },
    });

    await prisma.userPermission.deleteMany({
      where: { permissionId: id },
    });

    return prisma.permission.delete({
      where: { id },
    });
  }
}
