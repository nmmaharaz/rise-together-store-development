import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import httpStatus from "http-status";

import config from "../config";
import { JwtPayload } from "../../interface/jwtInterface";
import { getUserPermissions } from "../../utils/getUserPermissions";
import ApiError from "../../utils/apiErrors";

// Authentication middleware (Header OR Cookie token support)
export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const host = req.path
  //  1) Header token (Bearer)
  const authHeader = req.headers.authorization;
  const headerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

  //  2) Cookie token
  const cookieToken = req.cookies?.accessToken;

  //  3) Prefer header, fallback to cookie
  const token = headerToken || cookieToken;
  
  if (!token) {
    return res.status(httpStatus.UNAUTHORIZED).json({
      success: false,
      message: "Unauthorized: token missing",
    });
  }
  
  try {
    const decoded = jwt.verify(token, config.jwt_secret as string)
    //  payload validation
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      !("userId" in decoded) ||
      !("role" in decoded)
    ) {
      return res.status(httpStatus.UNAUTHORIZED).json({
        success: false,
        message: "Invalid token payload",
      });
    }

    // attach user to req
    req.user = decoded as JwtPayload;

    return next();
  } catch (err) {
    return res.status(httpStatus.UNAUTHORIZED).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

// Authorization middleware (RBAC/permissions)
export const authorize =
  (requiredPermission: string) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.userId;
      const role = req.user?.role;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized user",
        });
      }

      // Super Admin bypass
      if (role === "SUPER_ADMIN") {
        return next();
      }

      const permissions = await getUserPermissions(userId);
      console.log(permissions, "User Permisssions")

      const hasPermission = permissions.some(
        (perm) =>
          perm === requiredPermission || perm.startsWith(requiredPermission),
      );

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: insufficient permissions",
        });
      }

      return next();
    } catch (error) {
      next(error);
    }
  };
