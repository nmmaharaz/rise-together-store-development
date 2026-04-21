import { Request, Response } from "express";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import httpStatus from "http-status";
import * as rolePermissionService from "./rolePermission.service";

/**
 * Assign single permission
 */
export const assignPermission = catchAsync(
  async (req: Request, res: Response) => {
    const { roleId, permissionId, allowed } = req.body;

    const result = await rolePermissionService.assignPermissionToRole(
      roleId,
      permissionId,
      allowed,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Permission assigned successfully",
      data: result,
    });
  },
);

/**
 * Assign multiple permissions
 */
export const assignMultiplePermissions = catchAsync(
  async (req: Request, res: Response) => {
    const { roleId, permissions } = req.body;

    const result = await rolePermissionService.assignMultiplePermissionsToRole(
      roleId,
      permissions,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Multiple permissions assigned successfully",
      data: result,
    });
  },
);

/**
 * Get role permissions
 */
export const getRolePermissions = catchAsync(
  async (req: Request, res: Response) => {
    const roleId = req.params.roleId as string;

    const result = await rolePermissionService.getRolePermissions(roleId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Role permissions fetched successfully",
      data: result,
    });
  },
);

/**
 * Update role permission
 */
export const updateRolePermission = catchAsync(
  async (req: Request, res: Response) => {
    const { roleId, permissionId, allowed } = req.body;

    const result = await rolePermissionService.updateRolePermission(
      roleId,
      permissionId,
      allowed,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Permission updated successfully",
      data: result,
    });
  },
);

/**
 * Remove permission
 */
export const removePermission = catchAsync(
  async (req: Request, res: Response) => {
    const { roleId, permissionId } = req.body;

    const result = await rolePermissionService.removePermissionFromRole(
      roleId,
      permissionId,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: result.message,
      data: null,
    });
  },
);
