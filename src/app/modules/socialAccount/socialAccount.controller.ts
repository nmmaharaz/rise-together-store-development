import { Request, Response } from "express";
import { SocialAccountService } from "./socialAccount.service";
import getVendorStoreId from "../../helpers/getVendorStoreId";

const createSocialAccount = async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);

  const result = await SocialAccountService.createSocialAccount(
    storeId,
    req.body,
  );

  res.status(201).json({
    success: true,
    message: "Social account created successfully",
    data: result,
  });
};

const getStoreSocialAccounts = async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);

  const result = await SocialAccountService.getStoreSocialAccounts(storeId);

  res.status(200).json({
    success: true,
    data: result,
  });
};

const getActiveSocialAccounts = async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);

  const result = await SocialAccountService.getActiveSocialAccounts(storeId);

  res.status(200).json({
    success: true,
    data: result,
  });
};

const getSingleSocialAccount = async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const result = await SocialAccountService.getSingleSocialAccount(id);

  res.status(200).json({
    success: true,
    data: result,
  });
};

const updateSocialAccount = async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const result = await SocialAccountService.updateSocialAccount(id, req.body);

  res.status(200).json({
    success: true,
    message: "Social account updated successfully",
    data: result,
  });
};

const deleteSocialAccount = async (req: Request, res: Response) => {
  const id = req.params.id as string;

  await SocialAccountService.deleteSocialAccount(id);

  res.status(200).json({
    success: true,
    message: "Social account deleted successfully",
  });
};

const toggleSocialAccountStatus = async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const result = await SocialAccountService.toggleSocialAccountStatus(id);

  res.status(200).json({
    success: true,
    message: "Social account status updated",
    data: result,
  });
};

export const SocialAccountController = {
  createSocialAccount,
  getStoreSocialAccounts,
  getSingleSocialAccount,
  updateSocialAccount,
  deleteSocialAccount,
  toggleSocialAccountStatus,
  getActiveSocialAccounts,
};
