import { Request, Response } from "express";
import catchAsync from "../../../utils/catchAsync";
import {
  createEmployee,
  getStoreUsersService,
  getUserByEmailService,
  getUsersByRoleService,
  verifyEmployee,
} from "./employee.service";
import { error } from "node:console";

export const createEmployeeController = catchAsync(
  async (req: Request, res: Response) => {
    const vendorId = req.user?.userId;

    if (!vendorId) {
      throw new Error("unauthorized");
    }

    const employee = await createEmployee(vendorId, req.body);

    res.status(201).json({
      success: true,
      message: "Employee created. Verification email sent to vendor.",
      data: employee,
    });
  },
);

export const verifyEmployeeController = catchAsync(
  async (req: Request, res: Response) => {
    const { code } = req.query;

    const employee = await verifyEmployee(code as string);

    res.json({
      success: true,
      message: "Employee verified successfully",
      data: employee,
    });
  },
);

export const getStoreUsers = async (
  req: Request & { user?: any },
  res: Response,
) => {
  try {
    const vendorId = req.user.userId;

    const users = await getStoreUsersService(vendorId);

    res.json({
      success: true,
      data: users,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const getUsersByRole = async (
  req: Request & { user?: any },
  res: Response,
) => {
  try {
    const vendorId = req.user.userId;
    const role = req.params.role as string;

    const users = await getUsersByRoleService(vendorId, role);

    res.json({
      success: true,
      data: users,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const getUserByEmail = async (
  req: Request & { user?: any },
  res: Response,
) => {
  try {
    const vendorId = req.user.userId;
    const email = req.params.email as string;

    const user = await getUserByEmailService(vendorId, email);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
