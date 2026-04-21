import { Request, Response } from "express";
import * as faqService from "./faq.service";
import catchAsync from "../../../utils/catchAsync";
import getVendorStoreId from "../../helpers/getVendorStoreId";

/**
 * CREATE FAQ
 */
export const createFaq = catchAsync(async (req: any, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);

  const result = await faqService.createFaq(storeId, req.body);

  res.status(201).json({
    success: true,
    message: "FAQ created successfully",
    data: result,
  });
});

/**
 * GET ALL (ADMIN)
 */
export const getAllFaqs = catchAsync(async (req: any, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);

  const result = await faqService.getAllFaqs(storeId);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * GET SINGLE
 */
export const getSingleFaq = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const result = await faqService.getSingleFaq(id);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * UPDATE FAQ
 */
export const updateFaq = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const result = await faqService.updateFaq(id, req.body);

  res.json({
    success: true,
    message: "FAQ updated successfully",
    data: result,
  });
});

/**
 * DELETE FAQ
 */
export const deleteFaq = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;

  await faqService.deleteFaq(id);

  res.json({
    success: true,
    message: "FAQ deleted successfully",
  });
});

/**
 * PUBLIC FAQ (STORE FRONT)
 */
export const getStoreFaqs = catchAsync(async (req: any, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);

  const result = await faqService.getStoreFaqs(storeId);

  res.json({
    success: true,
    data: result,
  });
});
