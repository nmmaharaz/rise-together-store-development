import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";

import { getParamId } from "../../../utils/getParamId";

import { OrderService } from "./order.service";

const createOrder = catchAsync(async (req: Request, res: Response) => {
  console.log("req.user =>", req.user);

  const userId = (req.user as any)?.id || (req.user as any)?.userId;
  console.log("controller userId =>", userId);

  const result = await OrderService.createOrder(userId, req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Order created successfully",
    data: result,
  });
});

const confirmOrder = catchAsync(async (req: Request, res: Response) => {
  const orderId = getParamId(req.params.id);
  const result = await OrderService.confirmOrder(orderId, req.body?.meta);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order confirmed successfully",
    data: result,
  });
});

const cancelOrder = catchAsync(async (req: Request, res: Response) => {
  const orderId = getParamId(req.params.id);
  const result = await OrderService.cancelOrder(orderId, req.body?.meta);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order cancelled successfully",
    data: result,
  });
});

const getAllOrders = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId as string;
  const result = await OrderService.getAllOrders(userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Orders retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getSingleOrder = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId as string;
  const orderId = getParamId(req.params.id);

  const result = await OrderService.getSingleOrder(orderId, userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order fetched successfully",
    data: result,
  });
});

const updateOrder = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId as string;
  const orderId = getParamId(req.params.id);

  const result = await OrderService.updateOrder(orderId, userId, {
    status: req.body.status,
    paymentStatus: req.body.paymentStatus,
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order updated successfully",
    data: result,
  });
});

const deleteOrder = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId as string;
  const orderId = getParamId(req.params.id);

  await OrderService.deleteOrder(orderId, userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order deleted successfully",
    data: null,
  });
});

const getOrderSummary = catchAsync(async (req, res) => {
  const userId = req.user!.userId;

  const result = await OrderService.getOrderSummary(userId, req.query);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order summary retrieved successfully",
    data: result,
  });
});

export const OrderController = {
  createOrder,
  confirmOrder,
  cancelOrder,
  getAllOrders,
  getSingleOrder,
  updateOrder,
  deleteOrder,
  getOrderSummary,
};
