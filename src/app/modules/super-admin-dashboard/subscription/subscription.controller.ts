import { Request, Response, NextFunction } from 'express';
import { SubscriptionService } from './subscription.service';
import {
  getSubscriptionsQuerySchema,
  subscriptionIdParamSchema,
  changePlanSchema,
  extendSubscriptionSchema,
} from './subscription.validation';

const getAllSubscriptions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = getSubscriptionsQuerySchema.parse(req.query);
    const result = await SubscriptionService.getAllSubscriptions(query);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Subscriptions retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getSubscriptionStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await SubscriptionService.getSubscriptionStats();

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Subscription stats retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getSubscriptionById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = subscriptionIdParamSchema.parse(req.params);
    const result = await SubscriptionService.getSubscriptionById(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Subscription details retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const changePlan = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = subscriptionIdParamSchema.parse(req.params);
    const { planId, paymentMethod } = changePlanSchema.parse(req.body);
    const result = await SubscriptionService.changePlan(id, planId, paymentMethod);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Subscription plan changed successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const cancelSubscription = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = subscriptionIdParamSchema.parse(req.params);
    const result = await SubscriptionService.cancelSubscription(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const extendSubscription = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = subscriptionIdParamSchema.parse(req.params);
    const { days } = extendSubscriptionSchema.parse(req.body);
    const result = await SubscriptionService.extendSubscription(id, days);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: `Subscription extended by ${days} days`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const SubscriptionController = {
  getAllSubscriptions,
  getSubscriptionStats,
  getSubscriptionById,
  changePlan,
  cancelSubscription,
  extendSubscription,
};