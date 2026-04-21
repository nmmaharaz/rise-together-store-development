import { mailTransporter } from "./mailer";
import config from "../app/config";
import { prisma } from "../app/lib/prisma";
import { INotification } from "../app/modules/notification/notification.interface";

const EMAIL_TYPES = new Set([
  "ORDER_CREATED",
  "ORDER_CONFIRMED",
  "ORDER_CANCELLED",
  "PAYMENT_SUCCESS",
  "PAYMENT_FAILED",
  "PAYMENT_CANCELLED",
]);

export async function sendNotificationEmail(payload: INotification) {
  // only important types → email যাবে
  if (!EMAIL_TYPES.has(payload.type)) return;

 const user = await prisma.user.findUnique({
  where: { id: payload.userId },
  select: { email: true, name: true, notificationEnabled: true },
});

if (!user?.email) return;
if (!user.notificationEnabled) return;

await mailTransporter.sendMail({
  from: process.env.EMAIL_FROM || config.email_from || config.email_user,
  to: user.email,
  subject: payload.title,
  html: payload.message,
});
}
