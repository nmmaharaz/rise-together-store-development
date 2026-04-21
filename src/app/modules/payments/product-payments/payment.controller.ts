import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../utils/catchAsync";
import sendResponse from "../../../../utils/sendResponse";
import { PaymentService } from "./payment.service";
import config from "../../../config/index";

// CREATE SSLCommerz SESSION
const createSSLSession = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const { orderId } = req.body;

  if (!orderId) {
    return sendResponse(res, {
      statusCode: httpStatus.BAD_REQUEST,
      success: false,
      message: "orderId is required",
      data: null,
    });
  }

  const gatewayURL = await PaymentService.createSSLSession(orderId, userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "SSLCommerz payment session created",
    data: { gatewayURL },
  });
});

// SSLCommerz SUCCESS
const sslSuccess = catchAsync(async (req: Request, res: Response) => {
  await PaymentService.handleSSLSuccess(req.body);
  return res.redirect(`${config.frontend_url}/payment-success`);
});

// SSLCommerz FAIL
const sslFail = catchAsync(async (req: Request, res: Response) => {
  const { tran_id } = req.body;
  await PaymentService.handleSSLFailOrCancel(tran_id, "FAILED");
  return res.redirect(`${config.frontend_url}/payment-failed`);
});

// SSLCommerz CANCEL
const sslCancel = catchAsync(async (req: Request, res: Response) => {
  const { tran_id } = req.body;
  await PaymentService.handleSSLFailOrCancel(tran_id, "CANCELLED");
  return res.redirect(`${config.frontend_url}/payment-cancelled`);
});

// CREATE bKash PAYMENT
const createBkashPayment = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const { orderId } = req.body;

  if (!orderId) {
    return sendResponse(res, {
      statusCode: httpStatus.BAD_REQUEST,
      success: false,
      message: "orderId is required",
      data: null,
    });
  }

  const result = await PaymentService.createBkashPayment(orderId, userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "bKash payment session created",
    data: result,
  });
});

// EXECUTE bKash PAYMENT (callback)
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

  // If user cancels on bKash UI, usually "status=failure"
  if (status === "failure") {
    // optional: you can still call execute to mark FAILED.
    const ok = await PaymentService.executeBkashPayment(paymentID as string);
    return res.redirect(
      ok ? `${config.frontend_url}/payment-success` : `${config.frontend_url}/payment-failed`,
    );
  }

  const success = await PaymentService.executeBkashPayment(paymentID as string);

  return res.redirect(
    success ? `${config.frontend_url}/payment-success` : `${config.frontend_url}/payment-failed`,
  );
});

export const ProductPaymentController = {
  createSSLSession,
  sslSuccess,
  sslFail,
  sslCancel,
  createBkashPayment,
  executeBkashPayment,
};