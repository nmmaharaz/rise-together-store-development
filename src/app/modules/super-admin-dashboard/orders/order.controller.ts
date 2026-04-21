import { Request, Response, NextFunction } from 'express';
import { OrderService } from './order.service';
import {
  getOrdersQuerySchema,
  orderIdParamSchema,
  updateOrderStatusSchema,
} from './order.validation';

const getAllOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = getOrdersQuerySchema.parse(req.query);
    const result = await OrderService.getAllOrders(query);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Orders retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getOrderStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await OrderService.getOrderStats();

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Order stats retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = orderIdParamSchema.parse(req.params);
    const result = await OrderService.getOrderById(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Order details retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = orderIdParamSchema.parse(req.params);
    const { status } = updateOrderStatusSchema.parse(req.body);
    const result = await OrderService.updateOrderStatus(id, status);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: `Order status updated to ${status}`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const softDeleteOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = orderIdParamSchema.parse(req.params);
    const result = await OrderService.softDeleteOrder(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Order cancelled successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const OrderController = {
  getAllOrders,
  getOrderStats,
  getOrderById,
  updateOrderStatus,
  softDeleteOrder,
};