// src/middleware/customerAuth.middleware.ts
//
// Verifies the customer JWT and ensures the token's storeId
// matches the store resolved from the subdomain.
//
// This double-check is critical:
//   Token says  → storeId: "store_111"
//   Subdomain   → storeId: "store_222"
//   Result      → 403 REJECTED
//
// A customer from store A can never access store B's data
// even if they somehow have a valid token.

import { Request, Response, NextFunction } from "express";
import jwt                                  from "jsonwebtoken";

type CustomerTokenPayload = {
  userId:          string;
  email:           string;
  role:            string;
  customerStoreId: string;
};

export function customerAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "No token provided",
      });
      return;
    }

    const token   = authHeader.split(" ")[1];
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string
    ) as CustomerTokenPayload;

    // Ensure it's actually a customer token
    if (decoded.role !== "CUSTOMER") {
      res.status(403).json({
        success: false,
        message: "Access denied",
      });
      return;
    }

    // ✅ The critical check — token storeId must match subdomain storeId
    // req.store is set by resolveStore middleware which runs before this
    if (!req.store || decoded.customerStoreId !== req.store.id) {
      res.status(403).json({
        success: false,
        message: "Token does not match this store",
      });
      return;
    }

    // Attach to req.user — same shape your other middleware uses
    req.user = {
      userId:          decoded.userId,
      email:           decoded.email,
      role:            decoded.role,
      customerStoreId: decoded.customerStoreId,
    };

    next();
  } catch (err) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
}