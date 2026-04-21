import { Request, Response, NextFunction } from "express";
import {
  getAllCouriersService,
  getCourierByIdService,
  createCourierService,
  updateCourierService,
  deleteCourierService,
  toggleCourierStatusService,
} from "./courier.service";
import {
  CourierIdParam,
  CreateCourierInput,
  UpdateCourierInput,
} from "./courier.validation";

export const CourierController = {
  /**
   * Get all couriers
   */
  async getAll(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await getAllCouriersService();
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get single courier
   */
  async getOne(
    req: Request<CourierIdParam>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const result = await getCourierByIdService(req.params);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Create courier
   */
  async create(
    req: Request<{}, {}, CreateCourierInput>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const result = await createCourierService(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Update courier
   */
  async update(
    req: Request<CourierIdParam, {}, UpdateCourierInput>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const result = await updateCourierService(req.params, req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Delete courier
   */
  async delete(
    req: Request<CourierIdParam>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const result = await deleteCourierService(req.params);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Toggle courier status
   */
  async toggleStatus(
    req: Request<CourierIdParam>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const result = await toggleCourierStatusService(req.params);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
};
