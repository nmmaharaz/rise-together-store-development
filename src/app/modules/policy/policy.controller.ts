import { Request, Response } from "express";
import * as policyService from "./policy.service";
import catchAsync from "../../../utils/catchAsync";
import getVendorStoreId from "../../helpers/getVendorStoreId";

/**
 * CREATE POLICY
 */
export const createPolicy = catchAsync(async (req: any, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);
  const result = await policyService.createPolicy(storeId, req.body);

  res.status(201).json({
    success: true,
    message: "Policy created successfully",
    data: result,
  });
});

/**
 * GET ALL (ADMIN)
 */
export const getAllPolicies = catchAsync(async (req: any, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);
  const result = await policyService.getAllPolicies(storeId);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * GET SINGLE
 */
export const getSinglePolicy = catchAsync(async (req: any, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);
  const { id } = req.params;

  const result = await policyService.getSinglePolicy(id, storeId);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * UPDATE POLICY
 */
export const updatePolicy = catchAsync(async (req: any, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);
  const { id } = req.params;

  const result = await policyService.updatePolicy(id, storeId, req.body);

  res.json({
    success: true,
    message: "Policy updated successfully",
    data: result,
  });
});

/**
 * DELETE POLICY
 */
export const deletePolicy = catchAsync(async (req: any, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);
  const { id } = req.params;

  await policyService.deletePolicy(id, storeId);

  res.json({
    success: true,
    message: "Policy deleted successfully",
  });
});

/**
 * PUBLIC: GET POLICY BY TYPE
 */
export const getPolicyByType = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    const storeId = await getVendorStoreId(userId!);
    const type = req.params.type as string;

    const result = await policyService.getPolicyByType(storeId, type);

    res.json({
      success: true,
      data: result,
    });
  },
);
