import httpStatus from "http-status";
import axios from "axios";
import qs from "qs";
import { prisma } from "../../../lib/prisma";
import { v4 as uuidv4 } from "uuid";
import ApiError from "../../../../utils/apiErrors";
import config from "../../../config/index";
import { OrderService } from "../../Orders/order.service";
import { OrderStatus } from "@prisma/client";
import { getBkashToken } from "../../../helpers/bkashGrandToken";
import { getStorePaymentCredentials } from "../../store/store_payment_creadentials/storeGatewayCredential.service";
// import { getStorePaymentCredentials } from "../../store/store_payment_creadentials/storeGatewayCredential.service";

// export const getStorePaymentCredentials = async (
//   storeId: string,
//   provider: paymentMethod,
// ) => {
//   const cred = await prisma.storeGatewayCredential.findUnique({
//     where: { storeId_provider: { storeId, provider } },
//   });

//   if (!cred || !cred.useOwnGateway || !cred.credentials) {
//     return null;
//   }

//   const decrypted = JSON.parse(decrypt(cred.credentials));
//   return decrypted;
// };

// SSLCommerz session create
const createSSLSession = async (orderId: string, userId: string) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) throw new ApiError(httpStatus.NOT_FOUND, "Order not found");

  // ownership check
  if (order.userId !== userId) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "You are not allowed to pay for this order",
    );
  }

  if (order.status !== OrderStatus.PLACED) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Order already processed");
  }

  if (!order.storeId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Order is not associated with a store",
    );
  }

  const transactionId = `SSL-${uuidv4()}`;

  const payment = await prisma.payment.create({
    data: {
      userId,
      orderId,
      amount: order.totalAmount,
      paymentMethod: "SSLCOMMERZ",
      paymentStatus: "PENDING",
      transactionId,
    },
  });

  const storeCreds = await getStorePaymentCredentials(
    order.storeId,
    "SSLCOMMERZ",
  );

  //  the exact creds used for THIS payment
  const usedStoreId = storeCreds?.storeId || config.sslcommerz_store_id!;
  const usedStorePass =
    storeCreds?.storePassword || config.sslcommerz_store_password!;

  const payload = {
    store_id: usedStoreId,
    store_passwd: usedStorePass,
    total_amount: order.totalAmount,
    currency: "BDT",
    tran_id: transactionId,
    success_url: config.sslcommerz_success_url_product!,
    fail_url: config.sslcommerz_fail_url_product!,
    cancel_url: config.sslcommerz_cancel_url_product!,

    cus_name: "Customer",
    cus_email: "customer@test.com",
    cus_phone: "01700000000",
    cus_add1: "Dhaka",
    cus_city: "Dhaka",
    cus_country: "Bangladesh",

    shipping_method: "NO",
    num_of_item: order.items.length,
    product_name: "Order Payment",
    product_category: "Ecommerce",
    product_profile: "physical-goods",
  };

  const response = await axios.post(
    config.sslcommerz_session_url!,
    qs.stringify(payload),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    },
  );

  if (!response.data?.GatewayPageURL) {
    throw new ApiError(httpStatus.BAD_REQUEST, "SSL session failed");
  }

  //  Save full payload + creds (so validate can use correct store)
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      gatewayPayload: {
        ...response.data,
        store_id: usedStoreId,
        store_passwd: usedStorePass,
      },
    },
  });

  return response.data.GatewayPageURL;
};

// SSLCommerz success
const handleSSLSuccess = async (payload: any) => {
  const { tran_id, val_id } = payload;

  if (!tran_id || !val_id) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid payment callback");
  }

  const payment = await prisma.payment.findUnique({
    where: { transactionId: tran_id },
  });

  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found");

  //  Idempotency: already success
  if (payment.paymentStatus === "SUCCESS") return true;

  //  Read correct store creds from saved gatewayPayload
  const gp: any = payment.gatewayPayload || {};
  const vStoreId = gp.store_id || config.sslcommerz_store_id!;
  const vStorePass = gp.store_passwd || config.sslcommerz_store_password!;

  const verify = await axios.get(
    `${config.sslcommerz_validation_url}?val_id=${val_id}&store_id=${vStoreId}&store_passwd=${vStorePass}&format=json`,
  );

  const vStatus = verify.data?.status;
  if (vStatus !== "VALID" && vStatus !== "VALIDATED") {
    throw new ApiError(httpStatus.BAD_REQUEST, "Payment validation failed");
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      paymentStatus: "SUCCESS",
      paidAt: new Date(),
      gatewayPayload: {
        tran_id: verify.data.tran_id,
        val_id: verify.data.val_id,
        bank_tran_id: verify.data.bank_tran_id,
        amount: verify.data.amount,
        card_type: verify.data.card_type,
        card_no: verify.data.card_no,

        // keep creds too (optional)
        store_id: vStoreId,
        store_passwd: vStorePass,
      },
    },
  });

  // will create notification + invoice email inside confirmOrder
  await OrderService.confirmOrder(payment.orderId!, {
    provider: "SSLCOMMERZ",
    tran_id,
    val_id,
  });

  return true;
};

// SSLCommerz fail/cancel
const handleSSLFailOrCancel = async (
  transactionId: string,
  status: "FAILED" | "CANCELLED" = "FAILED",
) => {
  if (!transactionId) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Transaction ID is required");
  }

  const payment = await prisma.payment.findUnique({
    where: { transactionId },
  });

  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found");

  // idempotent
  if (payment.paymentStatus === status) return true;

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      paymentStatus: status,
      gatewayPayload: { tran_id: transactionId },
    },
  });

  // will create notification (Payment Failed/Cancelled)
  await OrderService.cancelOrder(payment.orderId!, {
    provider: "SSLCOMMERZ",
    tran_id: transactionId,
    status,
  });

  return true;
};

// bKash create
const createBkashPayment = async (orderId: string, userId: string) => {
  const order = await prisma.order.findUnique({ where: { id: orderId } });

  if (!order) throw new ApiError(httpStatus.NOT_FOUND, "Order not found");

  // ownership check
  if (order.userId !== userId) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "You are not allowed to pay for this order",
    );
  }

  if (order.status !== OrderStatus.PLACED) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Order already processed");
  }

  if (!order.storeId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Order is not associated with a store",
    );
  }

  const storeCreds = await getStorePaymentCredentials(order.storeId, "BKASH");

  const finalCreds = {
    appKey: storeCreds?.appKey || config.bkash_apiKey!,
    appSecret: storeCreds?.appSecret || config.bkash_secretKey!,
    username: storeCreds?.username || config.bkash_username!,
    password: storeCreds?.password || config.bkash_password!,
    grantTokenUrl: storeCreds?.grantTokenUrl || config.bkash_grantTokenUrl!,
    createPaymentUrl:
      storeCreds?.createPaymentUrl || config.bkash_createPaymentUrl!,
  };

  const transactionId = `BKASH-${uuidv4()}`;

  const payment = await prisma.payment.create({
    data: {
      userId,
      orderId,
      amount: order.totalAmount,
      paymentMethod: "BKASH",
      paymentStatus: "PENDING",
      transactionId,
    },
  });

  const token = await getBkashToken(finalCreds);

  const response = await axios.post(
    finalCreds.createPaymentUrl,
    {
      mode: "0011",
      payerReference: "01700000000",
      callbackURL: `${config.backend_url}/api/v1/product-payments/bkash/execute`,
      amount: order.totalAmount.toString(),
      currency: "BDT",
      intent: "sale",
      merchantInvoiceNumber: transactionId,
    },
    {
      headers: {
        Authorization: token,
        "X-App-Key": finalCreds.appKey,
        "Content-Type": "application/json",
      },
    },
  );

  await prisma.payment.update({
    where: { id: payment.id },
    data: { gatewayPayload: response.data },
  });

  return { bkashURL: response.data.bkashURL };
};

// bKash execute
const executeBkashPayment = async (paymentID: string) => {
  const payment = await prisma.payment.findFirst({
    where: {
      gatewayPayload: { path: ["paymentID"], equals: paymentID },
    },
  });

  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found");

  //  idempotent
  if (payment.paymentStatus === "SUCCESS") return true;

  const order = await prisma.order.findUnique({
    where: { id: payment.orderId! },
  });

  if (!order || !order.storeId) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Order/store not found");
  }

  const storeCreds = await getStorePaymentCredentials(order.storeId, "BKASH");

  const finalCreds = {
    appKey: storeCreds?.appKey || config.bkash_apiKey!,
    appSecret: storeCreds?.appSecret || config.bkash_secretKey!,
    username: storeCreds?.username || config.bkash_username!,
    password: storeCreds?.password || config.bkash_password!,
    grantTokenUrl: storeCreds?.grantTokenUrl || config.bkash_grantTokenUrl!,
    executePaymentUrl:
      storeCreds?.executePaymentUrl || config.bkash_executePaymentUrl!,
  };

  const token = await getBkashToken(finalCreds);

  let data: any;
  try {
    const response = await axios.post(
      finalCreds.executePaymentUrl,
      { paymentID },
      {
        headers: {
          Authorization: token,
          "X-App-Key": finalCreds.appKey,
          "Content-Type": "application/json",
        },
      },
    );
    data = response.data;
  } catch (error: any) {
    data = error.response?.data;
  }

  if (data?.statusCode !== "0000") {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        paymentStatus: "FAILED",
        gatewayPayload: { paymentID: data?.paymentID },
      },
    });

    await OrderService.cancelOrder(payment.orderId!, {
      provider: "BKASH",
      paymentID,
      reason: data?.statusMessage || "FAILED",
    });

    return false;
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      paymentStatus: "SUCCESS",
      paidAt: new Date(),
      gatewayPayload: {
        paymentID: data.paymentID,
        trxID: data.trxID,
        transactionStatus: data.status,
        amount: data.amount,
        payerReference: data.payerReference,
        merchantInvoiceNumber: data.merchantInvoiceNumber,
      },
    },
  });

  await OrderService.confirmOrder(payment.orderId!, {
    provider: "BKASH",
    paymentID,
    trxID: data.trxID,
  });

  return true;
};

export const PaymentService = {
  createSSLSession,
  handleSSLSuccess,
  handleSSLFailOrCancel,
  createBkashPayment,
  executeBkashPayment,
};
