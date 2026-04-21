import { Request, Response } from "express";
import { TrustBadgeService } from "./trustBadges.service";


const createTrustBadge = async (req: Request, res: Response) => {
  const { storeId } = req.params as {storeId : string};

  const result = await TrustBadgeService.createTrustBadge(
    storeId,
    req.body
  );

  res.status(201).json({
    success: true,
    message: "Trust badge created successfully",
    data: result,
  });
};

const getTrustBadgesByStore = async (req: Request, res: Response) => {
  const { storeId } = req.params as {storeId : string};

  const result = await TrustBadgeService.getTrustBadgesByStore(
    storeId
  );

  res.status(200).json({
    success: true,
    message: "Trust badges fetched successfully",
    data: result,
  });
};

const updateTrustBadge = async (req: Request, res: Response) => {
  const { id } = req.params as {id : string};

  const result = await TrustBadgeService.updateTrustBadge(
    id,
    req.body
  );

  res.status(200).json({
    success: true,
    message: "Trust badge updated successfully",
    data: result,
  });
};

const deleteTrustBadge = async (req: Request, res: Response) => {
  const { id } = req.params as {id : string};

  await TrustBadgeService.deleteTrustBadge(id);

  res.status(200).json({
    success: true,
    message: "Trust badge deleted successfully",
  });
};

export const TrustBadgeController = {
  createTrustBadge,
  getTrustBadgesByStore,
  updateTrustBadge,
  deleteTrustBadge,
};