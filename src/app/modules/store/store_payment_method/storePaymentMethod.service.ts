import { prisma } from "../../../lib/prisma";
import ApiError from "../../../../utils/apiErrors";
import httpStatus from "http-status";
import {
  IStorePaymentMethodCreate,
  IStorePaymentMethodToggle,
} from "./storePaymentMethod.interface";
import { maskCredentials } from "../../../helpers/maskCredentials";

const storePaymentMethodSelect = {
  id: true,
  storeId: true,
  paymentMethodId: true,
  isEnabled: true,
  useOwnGateway: true,
  paymentMethod: {
    select: {
      name: true,
      isActive: true,
    },
  },
};

// Create or enable a payment method for a store
const createStorePaymentMethod = async (payload: IStorePaymentMethodCreate) => {
  const { storeId, paymentMethodId, useOwnGateway = false } = payload;

  return prisma.storePaymentMethod.upsert({
    where: { storeId_paymentMethodId: { storeId, paymentMethodId } },
    update: { isEnabled: true, useOwnGateway },
    create: { storeId, paymentMethodId, isEnabled: true, useOwnGateway },
    select: storePaymentMethodSelect,
  });
};

// Toggle isEnabled or useOwnGateway
const toggleStorePaymentMethod = async (
  id: string,
  payload: IStorePaymentMethodToggle,
) => {
  const method = await prisma.storePaymentMethod.findUnique({ where: { id } });
  if (!method)
    throw new ApiError(httpStatus.NOT_FOUND, "Store payment method not found");

  return prisma.storePaymentMethod.update({
    where: { id },
    data: {
      isEnabled: payload.isEnabled,
      useOwnGateway: payload.useOwnGateway ?? method.useOwnGateway,
    },
    select: storePaymentMethodSelect,
  });
};

// Get all payment methods for a store (including platform info)
const getStorePaymentMethods = async (storeId: string) => {
  return prisma.storePaymentMethod.findMany({
    where: { storeId },
    select: storePaymentMethodSelect,
    orderBy: { createdAt: "desc" },
  });
};

// Delete a store payment method
const deleteStorePaymentMethod = async (id: string) => {
  return prisma.storePaymentMethod.delete({
    where: { id },
    select: storePaymentMethodSelect,
  });
};

const syncAndGetStorePaymentMethods = async (storeId: string) => {
  //  platform methods
  const platformMethods = await prisma.platformPaymentMethod.findMany({
    select: { id: true },
  });

  //  store methods
  const storeMethods = await prisma.storePaymentMethod.findMany({
    where: { storeId },
    select: { id: true, paymentMethodId: true },
  });

  const platformIds = platformMethods.map((p) => p.id);
  const storeIds = storeMethods.map((s) => s.paymentMethodId);

  //  missing
  const missingMethods = platformIds.filter((id) => !storeIds.includes(id));

  //  extra
  const extraMethods = storeMethods.filter(
    (s) => !platformIds.includes(s.paymentMethodId),
  );

  //  create missing
  if (missingMethods.length > 0) {
    await prisma.storePaymentMethod.createMany({
      data: missingMethods.map((paymentMethodId) => ({
        storeId,
        paymentMethodId,
        isEnabled: false,
        useOwnGateway: false,
      })),
      skipDuplicates: true,
    });
  }

  //  delete extra
  if (extraMethods.length > 0) {
    await prisma.storePaymentMethod.deleteMany({
      where: {
        id: {
          in: extraMethods.map((m) => m.id),
        },
      },
    });
  }

  //  get final data WITH credentials
  const data = await prisma.storePaymentMethod.findMany({
    where: { storeId },
    select: {
      id: true,
      storeId: true,
      paymentMethodId: true,
      isEnabled: true,
      useOwnGateway: true,
      paymentMethod: {
        select: {
          name: true,
          isActive: true,
        },
      },
      store: false,
    },
  });

  //  fetch credentials separately
  const credentials = await prisma.storeGatewayCredential.findMany({
    where: { storeId },
    select: {
      id: true,
      paymentMethodId: true,
      credentials: true,
    },
  });

  const credMap = new Map(credentials.map((c) => [c.paymentMethodId, c]));

  // merge + mask
  return data.map((item) => {
    const credObj = credMap.get(item.paymentMethodId);

    return {
      ...item,
      hasCredentials: !!credObj,
      credentialId: credObj?.id || null,
      maskedCredentials: maskCredentials(credObj?.credentials ?? null),
    };
  });
};

export const StorePaymentMethodService = {
  createStorePaymentMethod,
  toggleStorePaymentMethod,
  getStorePaymentMethods,
  deleteStorePaymentMethod,
  syncAndGetStorePaymentMethods,
};
