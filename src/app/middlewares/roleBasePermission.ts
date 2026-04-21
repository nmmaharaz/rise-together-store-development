import { NextFunction, Request, Response } from "express";

export const rolePermission =
  (...requiredPermissions: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    const user = req.user as any;

    if (!user || !user.permissions) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const hasPermission = requiredPermissions.every(p =>
      user.permissions.includes(p)
    );

    if (!hasPermission) {
      return res.status(403).json({
        message: "Permission denied",
      });
    }

    next();
  };