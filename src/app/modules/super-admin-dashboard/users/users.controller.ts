import { Request, Response, NextFunction } from "express";
import { UserManagementService } from "./users.service";
import {
  getUsersQuerySchema,
  userIdParamSchema,
  changeRoleSchema,
  permissionIdParamSchema,
  assignPermissionsSchema,
} from "./users.validation";

// ═══════════════════════════════════════
//  USER CONTROLLERS
// ═══════════════════════════════════════

const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = getUsersQuerySchema.parse(req.query);
    const result = await UserManagementService.getAllUsers(query);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: "Users retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getUserStats = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await UserManagementService.getUserStats();

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: "User stats retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = userIdParamSchema.parse(req.params);
    const result = await UserManagementService.getUserById(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: "User details retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const activateUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = userIdParamSchema.parse(req.params);
    const result = await UserManagementService.activateUser(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: "User activated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const deactivateUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = userIdParamSchema.parse(req.params);
    const result = await UserManagementService.deactivateUser(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: "User deactivated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};


type Params = {
  id: string;
  permissionId: string;
};


const changeUserRole = async (
  req: Request<Params>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params; // ✅ now strictly string

    const { roleName } = req.body;

    const result = await UserManagementService.changeUserRole(id, roleName);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const assignPermissions = async (  req: Request<Params>,
  res: Response,
  next: NextFunction) => {
  try {
    const { id } = req.params;
    const { permissionIds } = req.body;

    const result = await UserManagementService.assignPermissions(id, permissionIds);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};


const removePermission = async (  req: Request<Params>,
  res: Response,
  next: NextFunction) => {
  try {
    const { id, permissionId } = req.params;

    const result = await UserManagementService.removePermission(id, permissionId);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const UserManagementController = {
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
