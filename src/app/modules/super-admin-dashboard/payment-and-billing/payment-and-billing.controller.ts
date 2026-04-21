import { Request, Response, NextFunction } from 'express';
import { PaymentBillingService } from './payment-and-billing.service';
import {
  getPaymentsQuerySchema,
  paymentIdParamSchema,
} from './payment-and-billing.validation';

const getAllPayments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = getPaymentsQuerySchema.parse(req.query);
    const result = await PaymentBillingService.getAllPayments(query);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Payments retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getPaymentStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await PaymentBillingService.getPaymentStats();

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Payment stats retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getPaymentById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paymentIdParamSchema.parse(req.params);
    const result = await PaymentBillingService.getPaymentById(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Payment details retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const PaymentBillingController = {
  getAllPayments,
  getPaymentStats,
  getPaymentById,
};