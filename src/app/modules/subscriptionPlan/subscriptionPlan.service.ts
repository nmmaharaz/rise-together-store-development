import httpStatus from "http-status";
import ApiError from "../../../utils/apiErrors";
import { prisma } from "../../lib/prisma";
import { NotificationService } from "../notification/notification.service";

type CreatePlanInput = {
  title: string;
  price: number;
  duration: number;
  description?: string;
  features: string[];
};

// Notification types (NEW)
const TYPES = {
  CREATED: "SUBSCRIPTION_PLAN_CREATED",
  UPDATED: "SUBSCRIPTION_PLAN_UPDATED",
  DELETED: "SUBSCRIPTION_PLAN_DELETED",
} as const;

const createPlan = async (data: CreatePlanInput, actorUserId?: string) => {
  if (!data) throw new ApiError(httpStatus.BAD_REQUEST, "Request body is required");

  const { features, ...planData } = data;

  if (!planData.title || !planData.price || !planData.duration) {
    throw new ApiError(httpStatus.BAD_REQUEST, "title, price, duration are required");
  }

  if (!Array.isArray(features) || features.length === 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, "features are required");
  }

  const plan = await prisma.subscriptionPlan.create({
    data: {
      ...planData,
      features: {
        create: features.map((feature) => ({ feature })),
      },
    },
    include: { features: true },
  });

  // 🔔 in-app + email (via NotificationService rules)
  if (actorUserId) {
    await NotificationService.createNotification({
      userId: actorUserId,
      title: "Subscription Plan Created",
      message: `Plan "${plan.title}" created successfully.`,
      type: TYPES.CREATED,
      metadata: { subscriptionPlanId: plan.id },
    });
  }

  return plan;
};

const getAllPlans = async () => {
  return prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    include: { features: true },
    orderBy: { duration: "asc" },
  });
};

const updatePlan = async (id: string, data: CreatePlanInput, actorUserId?: string) => {
  if (!id) throw new ApiError(httpStatus.BAD_REQUEST, "id is required");
  if (!data) throw new ApiError(httpStatus.BAD_REQUEST, "Request body is required");

  const { features, ...planData } = data;

  const exists = await prisma.subscriptionPlan.findUnique({ where: { id } });
  if (!exists) throw new ApiError(httpStatus.NOT_FOUND, "Subscription plan not found");

  // 1) update plan basic fields
  await prisma.subscriptionPlan.update({
    where: { id },
    data: planData,
  });

  // 2) replace features
  await prisma.subscriptionFeature.deleteMany({
    where: { subscriptionPlanId: id },
  });

  if (Array.isArray(features) && features.length > 0) {
    await prisma.subscriptionFeature.createMany({
      data: features.map((f) => ({
        subscriptionPlanId: id,
        feature: f,
      })),
    });
  }

  const updatedPlan = await prisma.subscriptionPlan.findUnique({
    where: { id },
    include: { features: true },
  });

  if (actorUserId && updatedPlan) {
    await NotificationService.createNotification({
      userId: actorUserId,
      title: "Subscription Plan Updated",
      message: `Plan "${updatedPlan.title}" updated successfully.`,
      type: TYPES.UPDATED,
      metadata: { subscriptionPlanId: updatedPlan.id },
    });
  }

  return updatedPlan;
};

const deletePlan = async (id: string, actorUserId?: string) => {
  if (!id) throw new ApiError(httpStatus.BAD_REQUEST, "id is required");

  const exists = await prisma.subscriptionPlan.findUnique({ where: { id } });
  if (!exists) throw new ApiError(httpStatus.NOT_FOUND, "Subscription plan not found");

  const deleted = await prisma.subscriptionPlan.delete({
    where: { id },
    include: { features: true },
  });

  if (actorUserId) {
    await NotificationService.createNotification({
      userId: actorUserId,
      title: "Subscription Plan Deleted",
      message: `Plan "${deleted.title}" deleted successfully.`,
      type: TYPES.DELETED,
      metadata: { subscriptionPlanId: deleted.id },
    });
  }

  return deleted;
};

export const subscriptionPlanService = {
  createPlan,
  getAllPlans,
  updatePlan,
  deletePlan,
};