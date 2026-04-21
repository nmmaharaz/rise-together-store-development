import { Request, Response, NextFunction } from "express";
import {
  getVendorCouriersService,
  addVendorCourierService,
  updateVendorCourierService,
  deleteVendorCourierService,
} from "./vendorCourier.service";
import {
  StoreIdParam,
  AddVendorCourierInput,
  VendorCourierIdParam,
  UpdateVendorCourierInput,
} from "./vendorCourier.validation";

export const VendorCourierController = {
  /**
   * Get all couriers for store
   */
  async getAll(req: Request<StoreIdParam>, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const result = await getVendorCouriersService(req.params, userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Add courier credentials
   */
  async add(
    req: Request<StoreIdParam, {}, AddVendorCourierInput>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = req.user?.userId;
      console.log("userId:", userId);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const result = await addVendorCourierService(
        req.params,
        req.body,
        userId,
      );
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Update courier credentials
   */
  async update(
    req: Request<VendorCourierIdParam, {}, UpdateVendorCourierInput>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const result = await updateVendorCourierService(
        req.params,
        req.body,
        userId,
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Delete courier
   */
  async delete(
    req: Request<VendorCourierIdParam>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const result = await deleteVendorCourierService(req.params, userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
};
