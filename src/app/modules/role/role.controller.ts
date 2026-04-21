import { Request, Response, NextFunction } from "express";
import { RoleService } from "./role.service";
import {
  CreateRoleInput,
  UpdateRoleInput,
  RoleIdParam,
} from "./role.validation";

export const RoleController = {
  async create(
    req: Request<{}, {}, CreateRoleInput>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const role = await RoleService.createRole(req.body);
      res.status(201).json(role);
    } catch (error) {
      next(error);
    }
  },

  async getAll(req: any, res: Response, next: NextFunction) {
    try {
      const roles = await RoleService.getRoles(req.user.type);
      res.json(roles);
    } catch (error) {
      next(error);
    }
  },

  async getOne(req: any, res: Response, next: NextFunction) {
    try {
      const role = await RoleService.getRoleById(req.params.id, req.user.type);

      if (!role) {
        return res.status(404).json({ message: "Role not found" });
      }

      res.json(role);
    } catch (error) {
      next(error);
    }
  },

  async update(req: any, res: Response, next: NextFunction) {
    try {
      const role = await RoleService.updateRole(
        req.params.id,
        req.body,
        req.user.role.type,
      );
      res.json(role);
    } catch (error) {
      next(error);
    }
  },

  async delete(req: any, res: Response, next: NextFunction) {
    try {
      await RoleService.deleteRole(req.params.id, req.user.role.type);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
