import { prisma } from "../../lib/prisma";
import { CreateRoleInput, UpdateRoleInput } from "./role.validation";
import { RolePermissionType } from "@prisma/client";

export const RoleService = {
  /* =========================
     CREATE
     ========================= */
  async createRole(data: CreateRoleInput) {
    return prisma.role.create({
      data: {
        name: data.name,
        type: data.type,
        rolePermissions: data.permissionIds
          ? {
              create: data.permissionIds.map((permissionId) => ({
                permissionId,
                allowed: true,
              })),
            }
          : undefined,
      },
      include: {
        rolePermissions: true,
      },
    });
  },

  /* =========================
     READ ALL (FILTERED)
     ========================= */
  async getRoles(currentUserType: RolePermissionType) {
    return prisma.role.findMany({
      where:
        currentUserType === RolePermissionType.VENDOR
          ? { type: RolePermissionType.VENDOR }
          : undefined,
      include: {
        rolePermissions: true,
        users: true,
      },
    });
  },

  /* =========================
     READ ONE
     ========================= */
  async getRoleById(id: string, currentUserType: RolePermissionType) {
    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        rolePermissions: true,
        users: true,
      },
    });

    if (!role) return null;

    // 🚫 Vendor cannot access ADMIN roles
    if (
      currentUserType === RolePermissionType.VENDOR &&
      role.type !== RolePermissionType.VENDOR
    ) {
      throw new Error("Unauthorized to access this role");
    }

    return role;
  },

  /* =========================
     UPDATE
     ========================= */
  async updateRole(
    id: string,
    data: UpdateRoleInput,
    currentUserType: RolePermissionType,
  ) {
    const existingRole = await prisma.role.findUnique({
      where: { id },
    });

    if (!existingRole) {
      throw new Error("Role not found");
    }

    // 🚫 Vendor cannot update ADMIN roles
    if (
      currentUserType === RolePermissionType.VENDOR &&
      existingRole.type !== RolePermissionType.VENDOR
    ) {
      throw new Error("Unauthorized to update this role");
    }

    return prisma.role.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.permissionIds && {
          rolePermissions: {
            deleteMany: {},
            create: data.permissionIds.map((permissionId) => ({
              permissionId,
              allowed: true,
            })),
          },
        }),
      },
      include: {
        rolePermissions: true,
      },
    });
  },

  /* =========================
     DELETE
     ========================= */
  async deleteRole(id: string, currentUserType: RolePermissionType) {
    const existingRole = await prisma.role.findUnique({
      where: { id },
    });

    if (!existingRole) {
      throw new Error("Role not found");
    }

    if (
      currentUserType === RolePermissionType.VENDOR &&
      existingRole.type !== RolePermissionType.VENDOR
    ) {
      throw new Error("Unauthorized to delete this role");
    }

    return prisma.role.delete({
      where: { id },
    });
  },
};
