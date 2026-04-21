import httpStatus from "http-status";
import { prisma } from "../../lib/prisma";
import {
  CreateSocialAccountInput,
  UpdateSocialAccountInput,
} from "./socialAccount.validation";
import ApiError from "../../../utils/apiErrors";

/**
 * CREATE SOCIAL ACCOUNT
 */
const createSocialAccount = async (
  storeId: string,
  payload: CreateSocialAccountInput,
) => {
  return prisma.socialAccount.create({
    data: {
      ...payload,
      storeId,
    },
  });
};

/**
 * GET ALL SOCIAL ACCOUNTS (ADMIN)
 */
const getStoreSocialAccounts = async (storeId: string) => {
  const accounts = await prisma.socialAccount.findMany({
    where: { storeId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      provider: true,
      providerLink: true,
      isActive: true,
    },
  });

  return {
    total: accounts.length,
    storeId,
    data: accounts,
  };
};

/**
 * GET SINGLE SOCIAL ACCOUNT
 */
const getSingleSocialAccount = async (id: string) => {
  const account = await prisma.socialAccount.findUnique({
    where: { id },
    select: {
      id: true,
      provider: true,
      providerLink: true,
      isActive: true,
      storeId: true,
    },
  });

  if (!account) {
    throw new ApiError(httpStatus.NOT_FOUND, "Social account not found");
  }

  return account;
};

/**
 * UPDATE SOCIAL ACCOUNT
 */
const updateSocialAccount = async (
  id: string,
  payload: UpdateSocialAccountInput,
) => {
  await getSingleSocialAccount(id); // ensure exists

  return prisma.socialAccount.update({
    where: { id },
    data: payload,
    select: {
      id: true,
      provider: true,
      providerLink: true,
      isActive: true,
      storeId: true,
    },
  });
};

/**
 * DELETE SOCIAL ACCOUNT
 */
const deleteSocialAccount = async (id: string) => {
  await getSingleSocialAccount(id);

  return prisma.socialAccount.delete({
    where: { id },
  });
};

/**
 * TOGGLE STATUS
 */
const toggleSocialAccountStatus = async (id: string) => {
  const account = await getSingleSocialAccount(id);

  return prisma.socialAccount.update({
    where: { id },
    data: {
      isActive: !account.isActive,
    },
    select: {
      id: true,
      provider: true,
      providerLink: true,
      isActive: true,
      storeId: true,
    },
  });
};

/**
 * PUBLIC SOCIAL ACCOUNTS (STORE FRONT)
 */
const getActiveSocialAccounts = async (storeId: string) => {
  const accounts = await prisma.socialAccount.findMany({
    where: {
      storeId,
      isActive: true,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      provider: true,
      providerLink: true,
    },
  });

  return {
    total: accounts.length,
    storeId,
    data: accounts,
  };
};

/**
 * EXPORT (YOUR STYLE)
 */
export const SocialAccountService = {
  createSocialAccount,
  getStoreSocialAccounts,
  getSingleSocialAccount,
  updateSocialAccount,
  deleteSocialAccount,
  toggleSocialAccountStatus,
  getActiveSocialAccounts,
};
