import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import httpStatus from "http-status";
import { WeightRuleService } from "./weight.rule.service";
import { getParamId } from "../../../../utils/getParamId";

const getAllWeightRules = catchAsync(async (req: Request, res: Response) => {
   
  const data = await WeightRuleService.getAll();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Weight rules fetched",
    data,
  });
});

const createWeightRule = catchAsync(async (req: Request, res: Response) => {
  const data = await WeightRuleService.create(req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Weight rule created",
    data,
  });
});

const updateWeightRule = catchAsync(async (req: Request, res: Response) => {
     const id = getParamId(req.params.id);
  const data = await WeightRuleService.update(id, req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Weight rule updated",
    data,
  });
});

const deleteWeightRule = catchAsync(async (req: Request, res: Response) => {
  const id = getParamId(req.params.id);
  const data = await WeightRuleService.remove(id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Weight rule deleted",
    data,
  });
});
const generateBulkWeightRules = catchAsync(async (req: Request, res: Response) => {
  const data = await WeightRuleService.generateBulkRules(req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Bulk weight rules created",
    data,
  });
});

export const WeightRuleController = {
  getAllWeightRules,
  createWeightRule,
  updateWeightRule,
  deleteWeightRule,
  generateBulkWeightRules
};

