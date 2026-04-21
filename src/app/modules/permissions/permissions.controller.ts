import { Request, Response, NextFunction } from "express";
import { PermissionsService } from "./permissions.service";

export class PermissionsController {
  static async create(req: any, res: Response, next: NextFunction) {
    try {
      const permission = await PermissionsService.create(req.body);
      res.status(201).json(permission);
    } catch (error) {
      next(error);
    }
  }

  static async findAll(req: any, res: Response, next: NextFunction) {
    try {
      const permissions = await PermissionsService.findAll(req.user.type);
      res.json(permissions);
    } catch (error) {
      next(error);
    }
  }

  static async findOne(req: any, res: Response, next: NextFunction) {
    try {
      const permission = await PermissionsService.findById(
        req.params.id,
        req.user.type,
      );

      if (!permission) {
        return res.status(404).json({ message: "Permission not found" });
      }

      res.json(permission);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: any, res: Response, next: NextFunction) {
    try {
      const permission = await PermissionsService.update(
        req.params.id,
        req.body,
        req.user.type,
      );
      res.json(permission);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: any, res: Response, next: NextFunction) {
    try {
      await PermissionsService.delete(req.params.id, req.user.role.type);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}
