import httpStatus from "http-status";
import axios from "axios";
import qs from "qs";
import { prisma } from "../../../lib/prisma";
import { v4 as uuidv4 } from "uuid";
import ApiError from "../../../../utils/apiErrors";
import config from "../../../config/index";
import { NotificationService } from "../../notification/notification.service";
import { mailTransporter } from "../../../../utils/mailer";
import { buildSubscriptionInvoiceTemplate } from "../../../../utils/emailTemplate";

/* ---------------- helpers ---------------- */

const addDays = (date: Date, days: number) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const getPlanDurationDays = (plan: any): number => {
  const raw = plan?.duration ?? plan?.durationDays ?? plan?.validDays ?? 30;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 30;
};

const sendSubscriptionInvoiceEmail = async (subscriptionId: string, paymentId?: string) => {
  const sub = await prisma.subscription.findUnique({
    where: { id: subscriptionId },
    include: {
      user: {
        select: {
          email: true,
          name: true,
          emailNotificationEnabled: true,
        },
      },
      plan: true, // adjust if needed
      payments: paymentId
        ? { where: { id: paymentId } }
        : { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (!sub) return;

  const userEmail = sub.user?.email;
  const allowEmail = sub.user?.emailNotificationEnabled !== false;
  if (!userEmail || !allowEmail) return;

  const p = sub.payments?.[0];
  if (!p || p.paymentStatus !== "SUCCESS") return;

  const html = buildSubscriptionInvoiceTemplate({
    name: sub.user?.name,
    email: userEmail,
    planTitle: sub.plan?.title ?? "Subscription Plan",
    amount: Number(p.amount),
    transactionId: p.transactionId,
    startDate: sub.startDate ?? new Date(),
    endDate: sub.endDate ?? addDays(new Date(), 30),
  });

  await mailTransporter.sendMail({
    from: process.env.EMAIL_FROM || config.email_from || config.email_user,
    to: userEmail,
    subject: `Subscription Invoice - ${sub.plan?.title ?? "Plan"}`,
    html,
  });
};

/* ---------------- SSLCommerz ---------------- */

// checkout session for sslcommerz
const createSSLSession = async (userId: string, subscriptionPlanId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  const plan = await prisma.subscriptionPlan.findUnique({
    where: { id: subscriptionPlanId, isActive: true },
  });
  if (!plan) throw new ApiError(httpStatus.NOT_FOUND, "Subscription plan not found");

  const subscription = await prisma.subscription.create({
    data: {
      userId,
      subscriptionPlanId: plan.id,
      startDate: null,
      endDate: null,
      status: "PENDING",
    },
  });

  const transactionId = `TXN-${uuidv4()}`;
  const payment = await prisma.payment.create({
    data: {
      userId,
      subscriptionId: subscription.id,
      amount: plan.price,
      paymentMethod: "SSLCommerz",
      paymentStatus: "PENDING",
      transactionId,
    },
  });

  // real customer info (fallback safe)
  const payload = {
    store_id: config.sslcommerz_store_id!,
    store_passwd: config.sslcommerz_store_password!,
    total_amount: plan.price,
    currency: "BDT",
    tran_id: transactionId,

    success_url: config.sslcommerz_success_url_subscription!,
    fail_url: config.sslcommerz_fail_url_subscription!,
    cancel_url: config.sslcommerz_cancel_url_subscription!,

    cus_name: user.name || "Customer",
    cus_email: user.email,
    cus_phone: "01700000000",
    cus_add1: "Dhaka",
    cus_city: "Dhaka",
    cus_country: "Bangladesh",

    shipping_method: "NO",
    num_of_item: 1,

    product_name: plan.title,
    product_category: "Subscription",
    product_profile: "digital-goods",

    product_amount: plan.price,
    vat: 0,
    discount_amount: 0,
    convenience_fee: 0,
  };

  const response = await axios.post(config.sslcommerz_session_url!, qs.stringify(payload), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  if (!response.data?.GatewayPageURL) throw new Error("SSLCommerz session failed");

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      gatewayPayload: {
        status: response.data.status,
        sessionkey: response.data.sessionkey,
        gatewayPageURL: response.data.GatewayPageURL,
      },
    },
  });

  return response.data.GatewayPageURL;
};

// SSLCommerz payment success
const handleSSLSuccess = async (payload: any) => {
  const { tran_id, val_id } = payload;
  if (!tran_id || !val_id) throw new ApiError(httpStatus.BAD_REQUEST, "Invalid payment callback");

  const payment = await prisma.payment.findUnique({
    where: { transactionId: tran_id },
    include: { subscription: { include: { plan: true } } },
  });
  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found");

  //  idempotency
  if (payment.paymentStatus === "SUCCESS") return true;

  const verifyResponse = await axios.get(
    `${config.sslcommerz_validation_url}?val_id=${val_id}&store_id=${config.sslcommerz_store_id}&store_passwd=${config.sslcommerz_store_password}&format=json`,
  );

  const vStatus = verifyResponse.data?.status;
  if (vStatus !== "VALID" && vStatus !== "VALIDATED") {
    throw new ApiError(httpStatus.BAD_REQUEST, "Payment validation failed");
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      paymentStatus: "SUCCESS",
      paidAt: new Date(),
      gatewayPayload: {
        tran_id: verifyResponse.data.tran_id,
        val_id: verifyResponse.data.val_id,
        amount: verifyResponse.data.amount,
        card_type: verifyResponse.data.card_type,
        bank_tran_id: verifyResponse.data.bank_tran_id,
        tran_date: verifyResponse.data.tran_date,
      },
    },
  });

  const durationDays = getPlanDurationDays(payment.subscription?.plan);
  const startDate = new Date();
  const endDate = addDays(startDate, durationDays);

  await prisma.subscription.update({
    where: { id: payment.subscriptionId as string },
    data: { status: "ACTIVE", startDate, endDate },
  });

  await NotificationService.createNotification({
    userId: payment.userId,
    type: "PAYMENT_SUCCESS",
    title: "Payment Successful",
    message: `Your subscription payment of Tk${payment.amount} was successful.`,
    metadata: {
      transactionId: payment.transactionId,
      subscriptionId: payment.subscriptionId,
    },
  });

  try {
    await sendSubscriptionInvoiceEmail(payment.subscriptionId as string, payment.id);
  } catch (e) {
    console.error("📧 Subscription invoice email failed:", e);
  }

  return true;
};

// SSLCommerz payment failed
const handleSSLFailPayment = async (transactionId: string) => {
  if (!transactionId) throw new ApiError(httpStatus.BAD_REQUEST, "Transaction ID is required");

  const payment = await prisma.payment.findUnique({ where: { transactionId } });
  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found");

  if (payment.paymentStatus === "FAILED") return true;

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      paymentStatus: "FAILED",
      gatewayPayload: { tran_id: transactionId },
    },
  });

  await prisma.subscription.update({
    where: { id: payment.subscriptionId as string },
    data: { status: "CANCELLED" },
  });

  await NotificationService.createNotification({
    userId: payment.userId,
    type: "PAYMENT_FAILED",
    title: "Payment Failed",
    message: "Your payment has failed. Please try again.",
    metadata: { transactionId },
  });

  return true;
};

// handle cancelled payment
const handleSSLCancelPayment = async (transactionId: string) => {
  if (!transactionId) throw new ApiError(httpStatus.BAD_REQUEST, "Transaction ID is required");

  const payment = await prisma.payment.findUnique({ where: { transactionId } });
  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found");

  if (payment.paymentStatus === "CANCELLED") return true;

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      paymentStatus: "CANCELLED",
      gatewayPayload: { tran_id: transactionId },
    },
  });

  await prisma.subscription.update({
    where: { id: payment.subscriptionId as string },
    data: { status: "CANCELLED" },
  });

  await NotificationService.createNotification({
    userId: payment.userId,
    type: "PAYMENT_CANCELLED",
    title: "Payment Cancelled",
    message: "You cancelled the payment.",
    metadata: { transactionId },
  });

  return true;
};

/* ---------------- bKash ---------------- */

const getBkashToken = async (): Promise<string> => {
  const response = await axios.post(
    config.bkash_grantTokenUrl!,
    { app_key: config.bkash_apiKey, app_secret: config.bkash_secretKey },
    {
      headers: {
        username: config.bkash_username!,
        password: config.bkash_password!,
        "Content-Type": "application/json",
      },
    },
  );

  return response.data.id_token;
};

const createBkashPayment = async (userId: string, subscriptionPlanId: string) => {
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { id: subscriptionPlanId, isActive: true },
  });
  if (!plan) throw new ApiError(httpStatus.NOT_FOUND, "Subscription plan not found");

  const subscription = await prisma.subscription.create({
    data: {
      userId,
      subscriptionPlanId: plan.id,
      startDate: null,
      endDate: null,
      status: "PENDING",
    },
  });

  const transactionId = `BKASH-${uuidv4()}`;

  const payment = await prisma.payment.create({
    data: {
      userId,
      subscriptionId: subscription.id,
      amount: plan.price,
      paymentMethod: "BKASH",
      paymentStatus: "PENDING",
      transactionId,
    },
  });

  const token = await getBkashToken();

  const response = await axios.post(
    config.bkash_createPaymentUrl!,
    {
      mode: "0011",
      payerReference: "01823074817",
      callbackURL: `${config.backend_url}/api/v1/subscription-payments/bkash/execute`,
      amount: plan.price.toString(),
      currency: "BDT",
      intent: "sale",
      merchantInvoiceNumber: transactionId,
    },
    {
      headers: {
        Authorization: token,
        "X-App-Key": config.bkash_apiKey!,
        "Content-Type": "application/json",
      },
    },
  );

  await prisma.payment.update({
    where: { id: payment.id },
    data: { gatewayPayload: response.data },
  });

  await NotificationService.createNotification({
    userId: payment.userId,
    type: "PAYMENT_PENDING",
    title: "Payment Started",
    message: `Your bKash payment of Tk${payment.amount} has been initiated.`,
    metadata: { transactionId: payment.transactionId, subscriptionId: payment.subscriptionId },
  });

  return { bkashURL: response.data.bkashURL };
};

const executeBkashPayment = async (paymentID: string) => {
  const token = await getBkashToken();

  let data: any;
  try {
    const response = await axios.post(
      config.bkash_executePaymentUrl!,
      { paymentID },
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: token,
          "X-App-Key": config.bkash_apiKey!,
        },
      },
    );
    data = response.data;
  } catch (error: any) {
    data = error.response?.data;
    if (!data) throw new ApiError(httpStatus.BAD_REQUEST, "bKash execute payment failed");
  }

  const payment = await prisma.payment.findFirst({
    where: {
      gatewayPayload: { path: ["paymentID"], equals: paymentID },
    },
  });
  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found");

  //  idempotency
  if (payment.paymentStatus === "SUCCESS") return true;

  if (data.statusCode !== "0000") {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { paymentStatus: "FAILED", gatewayPayload: { paymentID: data.paymentID } },
    });

    await prisma.subscription.update({
      where: { id: payment.subscriptionId as string },
      data: { status: "CANCELLED" },
    });

    await NotificationService.createNotification({
      userId: payment.userId,
      type: "PAYMENT_FAILED",
      title: "Payment Failed",
      message: "Your bKash payment failed. Please try again.",
      metadata: { transactionId: payment.transactionId },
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

  const sub = await prisma.subscription.findUnique({
    where: { id: payment.subscriptionId as string },
    include: { plan: true },
  });

  const durationDays = getPlanDurationDays(sub?.plan);
  const startDate = new Date();
  const endDate = addDays(startDate, durationDays);

  await prisma.subscription.update({
    where: { id: payment.subscriptionId as string },
    data: { status: "ACTIVE", startDate, endDate },
  });

  await NotificationService.createNotification({
    userId: payment.userId,
    type: "PAYMENT_SUCCESS",
    title: "Payment Successful",
    message: `Your bKash payment of Tk${payment.amount} was successful.`,
    metadata: { transactionId: payment.transactionId, subscriptionId: payment.subscriptionId },
  });

  try {
    await sendSubscriptionInvoiceEmail(payment.subscriptionId as string, payment.id);
  } catch (e) {
    console.error("📧 Subscription invoice email failed:", e);
  }

  return true;
};

//get all payments
const getAllPayments = async () => {
  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    include: { subscription: true },
  });

  return payments;
};

export const subcriptionPaymentService = {
  createSSLSession,
  getAllPayments,
  handleSSLSuccess,
  handleSSLFailPayment,
  handleSSLCancelPayment,
  createBkashPayment,
  executeBkashPayment,
};