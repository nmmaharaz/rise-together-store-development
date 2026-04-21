import { Request, Response } from "express";
import { featureService } from "./feature.service";
import catchAsync from "../../../utils/catchAsync";
import { logger } from "../../../utils/logger";

// ADD FEATURE
const createFeature = catchAsync(
  async(req:Request,res:Response)=>{
    const feature = await featureService.createFeature(req.body);
    logger.info(`Feature created: ${feature.id}`);
    res.status(201).json({
      success : true,
      message : "Feature added successfully",
      data : feature
    })
  }
)

// UPDATE FEATURE
const updateFeature = catchAsync(
  async(req:Request,res:Response)=>{
    const {id} = req.params as {id : string};
    const result = await featureService.updateFeature(id, req.body);
    logger.info(`Feature updated: ${id}`);
    res.json({
      success: true,
      message: "Feature updated successfully",
      data: result,
    });
  }
)


// DELETE FEATURE
const deleteFeature = catchAsync(
  async(req:Request,res:Response)=>{
    const {id} = req.params as {id : string};
    const result = await featureService.deleteFeature(id);
    logger.info(`Feature deleted: ${id}`);
    res.json({
      success: true,
      message: "Feature deleted successfully",
      data : result
    });
  }
)

export const subscriptionFeatureController = {
    createFeature,updateFeature,deleteFeature,
}