// for vendor dashboard analytics routes - to ensure only store owners can access their store analytics data
import { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";

export const checkStoreOwnership = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = req.user as { userId: string; role: string } | undefined;
    if (!user?.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (user.role === "VENDOR") return next();

    const rawStoreId = req.params.storeId;
    const storeId = Array.isArray(rawStoreId) ? rawStoreId[0] : rawStoreId;

    if (!storeId) {
      return res.status(400).json({ success: false, message: "Store ID is required." });
    }

    const store = await prisma.store.findUnique({
      where: { id: storeId }, // ✅ now always string
      select: { id: true, userId: true },
    });

    if (!store) {
      return res.status(404).json({ success: false, message: "Store not found." });
    }

    if (store.userId !== user.userId) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    (req as any).store = store;
    next();
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: "Failed to verify store ownership.",
      error: error.message,
    });
  }
};
