import { Request, Response } from "express";

import { navigationService } from "./navigation.service";
import catchAsync from "../../../../utils/catchAsync";


const createNavigation = catchAsync(async (req: Request, res: Response) => {
  const { storeId } = req.params as {storeId : string};
  const payload = req.body;

  const result = await navigationService.createNavigation(storeId, payload);

  res.status(201).json({
    success: true,
    message: "Navigation created successfully",
    data: result,
  });
});

const getNavigationByStore = catchAsync(async (req: Request, res: Response) => {
  const { storeId } = req.params as {storeId : string};;

  const result = await navigationService.getNavigationByStore(storeId);

  res.status(200).json({
    success: true,
    message: "Navigation fetched successfully",
    data: result,
  });
});

const updateNavigation = catchAsync(async (req: Request, res: Response) => {
  const { storeId } = req.params as {storeId : string};;
  const payload = req.body;

  const result = await navigationService.updateNavigation(storeId, payload);

  res.status(200).json({
    success: true,
    message: "Navigation updated successfully",
    data: result,
  });
});

const deleteNavigation = catchAsync(async (req: Request, res: Response) => {
  const { storeId } = req.params as {storeId : string};;

  const result = await navigationService.deleteNavigation(storeId);

  res.status(200).json({
    success: true,
    message: "Navigation deleted successfully",
    data: result,
  });
});

export const navigationController = {
  createNavigation,
  getNavigationByStore,
  updateNavigation,
  deleteNavigation,
};