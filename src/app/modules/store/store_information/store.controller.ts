// src/store/store.controller.ts
import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import { StoreService } from "./store.service";
import { StoreStatus } from "@prisma/client";
import { sanitizeStore } from "./store.response";

// Extracts audit context from req.
// ✅ Use req.user.id consistently — match whatever your auth middleware sets.
// If your middleware sets req.user.userId, change .id → .userId here and everywhere below.
function getAuditContext(req: Request) {
  return {
    userId: req.user!.userId, // ✅ userId not id
    userEmail: req.user!.email ?? "", // ✅ fallback because email is optional
    ipAddress: req.ip ?? "",
    userAgent: req.headers["user-agent"] ?? "",
  };
}

/* ---------------- CREATE ---------------- */
const createStore = catchAsync(async (req: Request, res: Response) => {
  // ✅ BUG 2 FIX: use req.user.id — same as getAuditContext, not req.user.userId
  const userId = req.user!.userId;
  

  const result = await StoreService.createStore(
    req.body,
    userId,
    getAuditContext(req),
    req.file,
  );

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Store created successfully",
    data: sanitizeStore(result),
  });
});

/* ---------------- GET ALL ---------------- */
const getAllStores = catchAsync(async (req: Request, res: Response) => {
  const { searchTerm, ...options } = req.query;

  const result = await StoreService.getAllStores(searchTerm as string, options);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Stores retrieved successfully",
    meta: result.meta,
    data: result.data.map(sanitizeStore),
  });
});

/* ---------------- GET BY SLUG ---------------- */
const getSingleStoreBySlug = catchAsync(async (req: Request, res: Response) => {
  const result = await StoreService.getSingleStoreBySlug(
    req.params.slug as string,
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Store retrieved successfully",
    data: sanitizeStore(result),
  });
});

/* ---------------- UPDATE ---------------- */
const updateStore = catchAsync(async (req: Request, res: Response) => {
  const result = await StoreService.updateStore(
    req.params.id as string,
    req.body,
    getAuditContext(req),
    req.file,
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Store updated successfully",
    data: sanitizeStore(result),
  });
});

/* ---------------- CHANGE STATUS ---------------- */
// ✅ was missing entirely — wired up from service
const changeStoreStatus = catchAsync(async (req: Request, res: Response) => {
  const { status } = req.body as { status: StoreStatus };

  if (!Object.values(StoreStatus).includes(status)) {
    return sendResponse(res, {
      statusCode: 400,
      success: false,
      message: "Invalid store status",
      data: null,
    });
  }

  const result = await StoreService.changeStoreStatus(
    req.params.id as string,
    status,
    getAuditContext(req),
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Store status updated successfully",
    data: result,
  });
});

/* ---------------- SOFT DELETE ---------------- */
const softDeleteStore = catchAsync(async (req: Request, res: Response) => {
  // ✅ BUG 1 FIX: pass getAuditContext — service now requires ctx
  const result = await StoreService.softDeleteStore(
    req.params.id as string,
    getAuditContext(req),
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Store deleted successfully",
    data: result,
  });
});

/* ---------------- RESTORE ---------------- */
const restoreStore = catchAsync(async (req: Request, res: Response) => {
  // ✅ BUG 1 FIX: pass getAuditContext
  const result = await StoreService.restoreStore(
    req.params.id as string,
    getAuditContext(req),
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Store restored successfully",
    data: result,
  });
});

/* ---------------- HARD DELETE ---------------- */
const hardDeleteStore = catchAsync(async (req: Request, res: Response) => {
  // ✅ BUG 1 FIX: pass getAuditContext
  const result = await StoreService.hardDeleteStore(
    req.params.id as string,
    getAuditContext(req),
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Store permanently deleted",
    data: result,
  });
});

/* ---------------- GET MY STORE ---------------- */
const getMyStore = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;

  const result = await StoreService.getMyStore(userId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: result ? "Store found" : "User has no store",
    data: result, // will be null if no store
  });
});

export const StoreController = {
  createStore,
  getAllStores,
  getSingleStoreBySlug,
  updateStore,
  changeStoreStatus, // ✅ added
  softDeleteStore,
  restoreStore,
  hardDeleteStore,
  getMyStore,
};
