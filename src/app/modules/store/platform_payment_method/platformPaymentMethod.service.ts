import { prisma } from "../../../lib/prisma";
import ApiError from "../../../../utils/apiErrors";
import httpStatus from "http-status";
import { ICreatePlatformPaymentMethod } from "./platformPaymentMethod.interface";

const paymentMethodSelect = {
  id: true,
  name: true,
  isActive: true,
};

const createPaymentMethod = async (payload: ICreatePlatformPaymentMethod) => {
  const exists = await prisma.platformPaymentMethod.findUnique({
    where: { name: payload.name },
  });

  if (exists) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Payment method already exists",
    );
  }

  return prisma.platformPaymentMethod.create({
    data: {
      name: payload.name,
    },
    select: paymentMethodSelect,
  });
};

const getAllPaymentMethods = async () => {
  return prisma.platformPaymentMethod.findMany({
    select: paymentMethodSelect,
    orderBy: { createdAt: "desc" },
  });
};

const getActivePaymentMethods = async () => {
  return prisma.platformPaymentMethod.findMany({
    where: { isActive: true },
    select: paymentMethodSelect,
    orderBy: { createdAt: "desc" },
  });
};

const togglePaymentMethod = async (id: string, isActive: boolean) => {
  const method = await prisma.platformPaymentMethod.findUnique({
    where: { id },
  });

  if (!method) {
    throw new ApiError(httpStatus.NOT_FOUND, "Payment method not found");
  }

  return prisma.platformPaymentMethod.update({
    where: { id },
    data: { isActive },
    select: paymentMethodSelect,
  });
};

const deletePaymentMethod = async (id: string) => {
  return prisma.platformPaymentMethod.delete({
    where: { id },
    select: paymentMethodSelect,
  });
};

export const PlatformPaymentMethodService = {
  createPaymentMethod,
  getAllPaymentMethods,
  getActivePaymentMethods,
  togglePaymentMethod,
  deletePaymentMethod,
};