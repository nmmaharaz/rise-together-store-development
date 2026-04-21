import { Request, Response } from "express";
import { BrandService } from "./brandShowcase.service";


const createBrand = async (req: Request, res: Response) => {
  const { storeId } = req.params as {storeId : string};

  const result = await BrandService.createBrand(storeId, req.body);

  res.status(201).json({
    success: true,
    message: "Brand created successfully",
    data: result,
  });
};

const getBrandsByStore = async (req: Request, res: Response) => {
  const { storeId } = req.params as {storeId : string};

  const result = await BrandService.getBrandsByStore(storeId);

  res.status(200).json({
    success: true,
    message: "Brands fetched successfully",
    data: result,
  });
};

const updateBrand = async (req: Request, res: Response) => {
  const { id } = req.params as {id : string};

  const result = await BrandService.updateBrand(id, req.body);

  res.status(200).json({
    success: true,
    message: "Brand updated successfully",
    data: result,
  });
};

const deleteBrand = async (req: Request, res: Response) => {
  const { id } = req.params as {id : string};

  await BrandService.deleteBrand(id);

  res.status(200).json({
    success: true,
    message: "Brand deleted successfully",
  });
};

export const BrandController = {
  createBrand,
  getBrandsByStore,
  updateBrand,
  deleteBrand,
};