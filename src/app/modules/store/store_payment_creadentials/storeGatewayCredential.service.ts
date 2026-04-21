import { prisma } from "../../../lib/prisma";
import ApiError from "../../../../utils/apiErrors";
import httpStatus from "http-status";
import { decrypt, encrypt } from "../../../../utils/encryption";
import { maskCredentials } from "../../../helpers/maskCredentials";

const selectFields = {
  id: true,
  storeId: true,
  paymentMethodId: true,
  credentials: true,
  paymentMethod: {
    select: {
      name: true,
    },
  },
};

export const getStorePaymentCredentials = async (
  storeId: string,
  paymentMethodId: string,
) => {
  const storeMethod = await prisma.storePaymentMethod.findUnique({
    where: {
      storeId_paymentMethodId: {
        storeId,
        paymentMethodId,
      },
    },
  });

  if (!storeMethod || !storeMethod.useOwnGateway) {
    return null;
  }

  const cred = await prisma.storeGatewayCredential.findUnique({
    where: {
      storeId_paymentMethodId: {
        storeId,
        paymentMethodId,
      },
    },
  });

  if (!cred || !cred.credentials) {
    return null;
  }

  const decrypted = JSON.parse(decrypt(cred.credentials));
  return decrypted;
};

const createCredential = async (payload: any) => {
  const { storeId, paymentMethodId, credentials } = payload;

  const encrypted = encrypt(JSON.stringify(credentials));

  return prisma.storeGatewayCredential.upsert({
    where: {
      storeId_paymentMethodId: {
        storeId,
        paymentMethodId,
      },
    },
    update: {
      credentials: encrypted,
    },
    create: {
      storeId,
      paymentMethodId,
      credentials: encrypted,
    },
    select: {
      id: true,
      storeId: true,
      paymentMethodId: true,
      paymentMethod: {
        select: { name: true },
      },
    },
  });
};

const updateCredential = async (id: string, payload: any) => {
  const exists = await prisma.storeGatewayCredential.findUnique({
    where: { id },
  });

  if (!exists) {
    throw new ApiError(httpStatus.NOT_FOUND, "Credential not found");
  }

  const encrypted = encrypt(JSON.stringify(payload.credentials));

  return prisma.storeGatewayCredential.update({
    where: { id },
    data: {
      credentials: encrypted,
    },
    select: {
      id: true,
      storeId: true,
      paymentMethodId: true,
      paymentMethod: {
        select: { name: true },
      },
    },
  });
};

const getStoreCredentials = async (storeId: string) => {
  const data = await prisma.storeGatewayCredential.findMany({
    where: { storeId },
    select: {
      id: true,
      paymentMethod: {
        select: { name: true },
      },
      credentials: true,
    },
  });

  return data.map((item) => ({
    id: item.id,
    paymentMethod: item.paymentMethod,
    hasCredentials: !!item.credentials,
    maskedCredentials: maskCredentials(item.credentials),
  }));
};

const deleteCredential = async (id: string) => {
  return prisma.storeGatewayCredential.delete({
    where: { id },
    select: {
      id: true,
      storeId: true,
      paymentMethodId: true,
      paymentMethod: {
        select: { name: true },
      },
    },
  });
};

export const StoreGatewayCredentialService = {
  createCredential,
  updateCredential,
  getStoreCredentials,
  deleteCredential,
};
