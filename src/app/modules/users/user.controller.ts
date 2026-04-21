import { Request, Response, NextFunction } from "express";
import {
  assignRolePermissionsService,
  getAllUsersService,
  getUserByIdService,
  deleteUser,
  updateUserPermission,
} from "./user.service";

import {
  AssignRolePermissionsInput,
  UpdateUserPermissionInput,
  UserIdParam,
  UserPermissionParam,
} from "./users.validation";

export const UserController = {
  /**
   * Assign role + permissions
   */
  async assignRolePermissions(
    req: Request<{}, {}, AssignRolePermissionsInput>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const result = await assignRolePermissionsService(req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  async updatePermission(
    req: Request<UserPermissionParam, {}, UpdateUserPermissionInput>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const result = await updateUserPermission(req.params, req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get all users
   */
  async getAll(_req: Request, res: Response, next: NextFunction) {
    try {
      const users = await getAllUsersService();
      res.status(200).json(users);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get single user
   */
  async getOne(req: Request<UserIdParam>, res: Response, next: NextFunction) {
    try {
      const user = await getUserByIdService(req.params.id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Delete user
   */
  async delete(req: Request<UserIdParam>, res: Response, next: NextFunction) {
    try {
      await deleteUser(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
