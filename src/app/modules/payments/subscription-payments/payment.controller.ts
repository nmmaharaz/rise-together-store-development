import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import httpStatus from "http-status";
import { subcriptionPaymentService} from "./payment.service";
import config from "../../../config";
import { logger } from "../../../../utils/logger";



// create ssl payment session
const createSSLPayment = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId; 
  const { subscriptionPlanId } = req.body;

  if (!subscriptionPlanId) {
    return sendResponse(res, {
      statusCode: httpStatus.BAD_REQUEST,
      success: false,
      message: "subscriptionPlanId is required",
      data: null,
    });
  }

  const gatewayUrl = await subcriptionPaymentService.createSSLSession(
    userId,
    subscriptionPlanId,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payment session created successfully",
    data: { gatewayUrl },
  });
});

// ssl payment success
const sslPaymentSuccess = catchAsync(async (req: Request, res: Response) => {
  await subcriptionPaymentService.handleSSLSuccess(req.body);
  return res.redirect(`${config.frontend_url}/payment-success`);
});

// ssl payment failed
const sslFailController = catchAsync(async (req: Request, res: Response) => {
  const { tran_id } = req.body;

  if (tran_id) {
    await subcriptionPaymentService.handleSSLFailPayment(tran_id);
  }

  return res.redirect(`${config.frontend_url}/payment-failed`);
});

// ssl payment cancelled
const sslCancelController = catchAsync(async (req: Request, res: Response) => {
  const { tran_id } = req.body;

  if (tran_id) {
    await subcriptionPaymentService.handleSSLCancelPayment(tran_id);
  }

  return res.redirect(`${config.frontend_url}/payment-cancelled`);
});

const createBkashPayment = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId; //  from auth middleware
  const { subscriptionPlanId } = req.body;

  if (!subscriptionPlanId) {
    return sendResponse(res, {
      statusCode: httpStatus.BAD_REQUEST,
      success: false,
      message: "subscriptionPlanId is required",
      data: null,
    });
  }

  const result = await subcriptionPaymentService.createBkashPayment(
    userId,
    subscriptionPlanId,
  );
  logger.info(`Payment processed , user: ${userId || "unknown"}`);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "bKash payment session created successfully",
    data: result,
  });
});

const executeBkashPayment = catchAsync(async (req: Request, res: Response) => {
  const { paymentID, status } = req.query;

  if (!paymentID) {
    return sendResponse(res, {
      statusCode: httpStatus.BAD_REQUEST,
      success: false,
      message: "paymentID is required",
      data: null,
    });
  }

  if (status === "failure") {
    await subcriptionPaymentService.executeBkashPayment(paymentID as string);
    return res.redirect(`${config.frontend_url}/payment-failed`);
  }

  const success = await subcriptionPaymentService.executeBkashPayment(paymentID as string);

  return res.redirect(
    success
      ? `${config.frontend_url}/payment-success`
      : `${config.frontend_url}/payment-failed`,
  );
});

// get all payments (admin-only হলে authorize লাগবে)
const getAllPayments = catchAsync(async (_req: Request, res: Response) => {
  const result = await subcriptionPaymentService.getAllPayments();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payments retrieved successfully",
    data: result,
  });
});

export const SubcriptionPaymentController = {
  createSSLPayment,
  sslPaymentSuccess,
  getAllPayments,
  sslFailController,
  sslCancelController,
  createBkashPayment,
  executeBkashPayment,
};