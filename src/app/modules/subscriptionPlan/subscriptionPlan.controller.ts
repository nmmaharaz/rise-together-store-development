import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import { subscriptionPlanService } from "./subscriptionPlan.service";

const createPlan = catchAsync(async (req: Request, res: Response) => {
  const actorUserId = req.user?.userId; // admin/user who is creating

  const plan = await subscriptionPlanService.createPlan(req.body, actorUserId);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Subscription plan created",
    data: plan,
  });
});

const getSubscriptionPlans = catchAsync(async (_req: Request, res: Response) => {
  const plans = await subscriptionPlanService.getAllPlans();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Subscription plans fetched",
    data: plans,
  });
});

const updateSubscriptionPlan = catchAsync(async (req: Request, res: Response) => {
  const actorUserId = req.user?.userId;
  const { id } = req.params as { id: string };

  const plan = await subscriptionPlanService.updatePlan(id, req.body, actorUserId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Subscription plan updated",
    data: plan,
  });
});

const deleteSubscriptionPlan = catchAsync(async (req: Request, res: Response) => {
  const actorUserId = req.user?.userId;
  const { id } = req.params as { id: string };

  const deleted = await subscriptionPlanService.deletePlan(id, actorUserId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Subscription plan deleted",
    data: deleted,
  });
});

export const subscriptionPlanController = {
  createPlan,
  getSubscriptionPlans,
  updateSubscriptionPlan,
  deleteSubscriptionPlan,
};