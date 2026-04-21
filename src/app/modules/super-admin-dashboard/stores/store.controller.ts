import { Request, Response, NextFunction } from 'express';
import { StoreManagementService } from './store.service';
import { getStoresQuerySchema, patchStoreSchema, storeIdParamSchema } from './store.validation';

const getAllStores = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = getStoresQuerySchema.parse(req.query);
    const result = await StoreManagementService.getAllStores(query);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Stores retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getStoreStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await StoreManagementService.getStoreStats();

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Store stats retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getStoreById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = storeIdParamSchema.parse(req.params);
    const result = await StoreManagementService.getStoreById(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Store details retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const suspendStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = storeIdParamSchema.parse(req.params);
    const result = await StoreManagementService.suspendStore(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Store suspended successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const unsuspendStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = storeIdParamSchema.parse(req.params);
    const result = await StoreManagementService.unsuspendStore(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Store unsuspended successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const softDeleteStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = storeIdParamSchema.parse(req.params);
    const result = await StoreManagementService.softDeleteStore(id);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Store deleted successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// store.controller.ts

const patchStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = patchStoreSchema.parse(req.body);
    const result = await StoreManagementService.patchStore(req.params.id as string, body);

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: 'Store updated successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const StoreManagementController = {
  getAllStores,
  getStoreStats,
  getStoreById,
  suspendStore,
  unsuspendStore,
  softDeleteStore,
  patchStore,
};