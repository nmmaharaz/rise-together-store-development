import { getIO } from "../../lib/socket";
import { prisma } from "../../lib/prisma";
import { INotification } from "./notification.interface";
import { mailTransporter } from "../../../utils/mailer";


const EMAIL_TYPES = new Set([
  "ORDER_CREATED",
  "ORDER_CONFIRMED",
  "ORDER_CANCELLED",
  "PAYMENT_SUCCESS",
  "PAYMENT_FAILED",
  "PAYMENT_CANCELLED", 
  "SUBSCRIPTION_PLAN_CREATED",
  "SUBSCRIPTION_PLAN_UPDATED",
  "SUBSCRIPTION_PLAN_DELETED",
]);

const createNotification = async (payload: INotification) => {
  if (!payload.userId || !payload.title || !payload.message) {
    throw new Error("Invalid notification payload");
  }

  //  global admin toggle
  const settings = await prisma.appSettings.findUnique({
    where: { id: "global" },
    select: { notificationsEnabled: true },
  });

  const globalEnabled = settings?.notificationsEnabled ?? true;
  if (!globalEnabled) return null;

  // per-user toggle
const user = await prisma.user.findUnique({
  where: { id: payload.userId },
  select: {
    notificationEnabled: true,
    emailNotificationEnabled: true, 
    email: true,
    name: true,
  },
});

console.log("GLOBAL:", globalEnabled);
console.log("USER:", user?.notificationEnabled);

  if (!user || !user.notificationEnabled) return null;

  //  save notification
  const notification = await prisma.notification.create({
    data: {
      userId: payload.userId,
      title: payload.title,
      message: payload.message,
      type: payload?.type,
      metadata: payload?.metadata ?? null,
    },
  });

  //  socket
  try {
    const io = getIO();
    io.to(payload.userId).emit("notification", notification);
  } catch (e) {
    console.error("Socket emit failed:", e);
  }

  //  email
 try {
  const shouldSendEmail =
  !!user.emailNotificationEnabled &&
  !!user.email &&
  !!payload.type &&
  EMAIL_TYPES.has(payload.type);

  if (shouldSendEmail) {
    await mailTransporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: user!.email,
      subject: payload.title,
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.6">
          <h2>${payload.title}</h2>
          <p>Hi ${user?.name ?? "there"},</p>
          <p>${payload.message}</p>
        </div>
      `,
    });
  }
} catch (e) {
  console.error("📧 Email send failed:", e);
}
  return notification;
};

const getUserNotifications = async (userId: string) => {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
};

const markAsRead = async (id: string) => {
  return prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });
};

const markAllAsRead = async (userId: string) => {
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
};


export const NotificationService = {
  createNotification,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  
};