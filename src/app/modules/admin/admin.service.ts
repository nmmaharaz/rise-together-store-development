import { prisma } from "../../lib/prisma";
import { sendBulkEmail } from "../../../utils/bulkEmail";
import ApiError from "../../../utils/apiErrors";
import { buildBroadcastEmailTemplate } from "../../../utils/emailTemplate";


const toggleGlobalNotifications = async (enabled: boolean) => {
  const settings = await prisma.appSettings.upsert({
    where: { id: "global" },
    update: { notificationsEnabled: enabled },
    create: {
      id: "global",
      notificationsEnabled: enabled,
    },
  });

  return settings;
};

const getGlobalSettings = async () => {
  const settings = await prisma.appSettings.findUnique({
    where: { id: "global" },
  });

  return settings ?? { id: "global", notificationsEnabled: true };
};



const broadcastEmail = async (body: { subject: string; message: string }) => {
  const { subject, message } = body;

  if (!subject || !message) {
    throw new ApiError(400, "subject and message are required");
  }

  console.log(" Broadcast started");

 type BroadcastUser = {
  email: string | null;
  name: string | null;
};

const users: BroadcastUser[] = await prisma.user.findMany({
  where: {
    isActive: true,
    emailNotificationEnabled: true,
    email: { not: "" },
  },
  select: { email: true, name: true },
});

const items = users
  .filter((u) => (u.email ?? "").trim().length > 0)
  .map((u) => ({
    to: u.email!.trim(),
    subject,
    html: buildBroadcastEmailTemplate({
      subject,
      message,
      name: u.name,
    }),
  }));

  const result = await sendBulkEmail(items, { concurrency: 15, delayMs: 0 });

  console.log("Broadcast finished:", result);

  return result;
};
export const AdminService = {
  toggleGlobalNotifications,
  getGlobalSettings,
  broadcastEmail,
};