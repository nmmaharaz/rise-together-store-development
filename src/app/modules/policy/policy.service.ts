import httpStatus from "http-status";
import { CreatePolicyInput, UpdatePolicyInput } from "./policy.validation";
import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";

/**
 * CREATE POLICY (only one per type per store)
 */
export const createPolicy = async (
  storeId: string,
  payload: CreatePolicyInput,
) => {
  const existing = await prisma.policy.findFirst({
    where: {
      storeId,
      type: payload.type,
    },
  });

  if (existing) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Policy already exists for this type",
    );
  }

  return prisma.policy.create({
    data: {
      ...payload,
      storeId,
    },
  });
};

/**
 * GET ALL POLICIES (ADMIN)
 */
export const getAllPolicies = async (storeId: string) => {
  return prisma.policy.findMany({
    where: { storeId },
    orderBy: { createdAt: "desc" },
  });
};

/**
 * GET SINGLE POLICY
 */
export const getSinglePolicy = async (id: string, storeId: string) => {
  const policy = await prisma.policy.findFirst({
    where: { id, storeId },
  });

  if (!policy) {
    throw new ApiError(httpStatus.NOT_FOUND, "Policy not found");
  }

  return policy;
};

/**
 * UPDATE POLICY
 */
export const updatePolicy = async (
  id: string,
  storeId: string,
  payload: UpdatePolicyInput,
) => {
  await getSinglePolicy(id, storeId);

  // prevent duplicate type change
  if (payload.type) {
    const existing = await prisma.policy.findFirst({
      where: {
        storeId,
        type: payload.type,
        NOT: { id },
      },
    });

    if (existing) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Policy already exists for this type",
      );
    }
  }

  return prisma.policy.update({
    where: { id },
    data: payload,
  });
};

/**
 * DELETE POLICY
 */
export const deletePolicy = async (id: string, storeId: string) => {
  await getSinglePolicy(id, storeId);

  return prisma.policy.delete({
    where: { id },
  });
};

/**
 * PUBLIC: GET POLICY BY TYPE
 */
export const getPolicyByType = async (storeId: string, type: string) => {
  const policy = await prisma.policy.findFirst({
    where: {
      storeId,
      type: type as any,
      isActive: true,
    },
  });

  if (!policy) {
    throw new ApiError(httpStatus.NOT_FOUND, "Policy not found");
  }

  return policy;
};
