
import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import * as CustomersService from "./customers.service";

/*
|--------------------------------------------------------------------------
| Get All Customers
|--------------------------------------------------------------------------
*/
export const getAllCustomers = catchAsync(
  async (req: Request, res: Response) => {
    const storeId = req.params.storeId as string;
    const { search, limit, offset, sort } = req.query;

    const data = await CustomersService.getAllCustomers({
      storeId,
      search: search as string,
      limit: Number(limit) || 20,
      offset: Number(offset) || 0,
      sort: sort as string,
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Customers retrieved successfully",
      data,
    });
  }
);

/*
|--------------------------------------------------------------------------
| New Customers (Last 7 Days)
|--------------------------------------------------------------------------
*/
export const getNewCustomers = catchAsync(
  async (req: Request, res: Response) => {
    const storeId = req.params.storeId as string;

    const data = await CustomersService.getNewCustomers(storeId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "New customers retrieved successfully",
      data,
    });
  }
);

/*
|--------------------------------------------------------------------------
| Top Buyers
|--------------------------------------------------------------------------
*/
export const getTopBuyers = catchAsync(
  async (req: Request, res: Response) => {
    const storeId = req.params.storeId as string;

    const data = await CustomersService.getTopBuyers(storeId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Top buyers retrieved successfully",
      data,
    });
  }
);

/*
|--------------------------------------------------------------------------
| Most Active Customers
|--------------------------------------------------------------------------
*/
export const getMostActiveCustomers = catchAsync(
  async (req: Request, res: Response) => {
    const storeId = req.params.storeId as string;

    const data = await CustomersService.getMostActiveCustomers(storeId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Most active customers retrieved successfully",
      data,
    });
  }
);

/*
|--------------------------------------------------------------------------
| Blocked Customers
|--------------------------------------------------------------------------
*/
export const getBlockedCustomers = catchAsync(
  async (req: Request, res: Response) => {
    const storeId = req.params.storeId as string;

    const data = await CustomersService.getBlockedCustomers(storeId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Blocked customers retrieved successfully",
      data,
    });
  }
);

/*
|--------------------------------------------------------------------------
| Inactive Customers
|--------------------------------------------------------------------------
*/
export const getInactiveCustomers = catchAsync(
  async (req: Request, res: Response) => {
    const storeId = req.params.storeId as string;

    const data = await CustomersService.getInactiveCustomers(storeId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Inactive customers retrieved successfully",
      data,
    });
  }
);

/*
|--------------------------------------------------------------------------
| Customer Details
|--------------------------------------------------------------------------
*/
export const getCustomerDetails = catchAsync(
  async (req: Request, res: Response) => {
    const customerId = req.params.customerId as string;

    const data = await CustomersService.getCustomerDetails(customerId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Customer details retrieved successfully",
      data,
    });
  }
);

/*
|--------------------------------------------------------------------------
| Customer Order History
|--------------------------------------------------------------------------
*/
export const getCustomerOrders = catchAsync(
  async (req: Request, res: Response) => {
    const customerId = req.params.customerId as string;
    const { limit, offset, storeId } = req.query;

    const data = await CustomersService.getCustomerOrders(
      customerId,
      storeId as string,
      Number(limit) || 20,
      Number(offset) || 0
    );

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Customer orders retrieved successfully",
      data,
    });
  }
);

/*
|--------------------------------------------------------------------------
| Customer Activity
|--------------------------------------------------------------------------
*/
export const getCustomerActivity = catchAsync(
  async (req: Request, res: Response) => {
    const customerId = req.params.customerId as string;

    const data = await CustomersService.getCustomerActivity(customerId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Customer activity retrieved successfully",
      data,
    });
  }
);
