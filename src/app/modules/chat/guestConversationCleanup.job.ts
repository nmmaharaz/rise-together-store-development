import cron from "node-cron";
import { prisma } from "../../lib/prisma";

export const startGuestConversationCleanupJob = () => {
  console.log(
    "📅 Guest Conversation Cleanup Job has been initialized (Schedule: 03:00 AM daily)",
  );
  cron.schedule("0 3 * * *", async () => {
    console.log(
      `[${new Date().toISOString()}] 🕒 Starting Guest Conversation Cleanup Job...`,
    );
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const deleted = await prisma.conversation.deleteMany({
        where: {
          type: "GUEST_VENDOR",
          lastActivityAt: {
            lt: sevenDaysAgo,
          },
        },
      });

      console.log(
        `Guest cleanup job executed. Deleted ${deleted.count} conversations`,
      );
    } catch (error) {
      console.error("Guest cleanup job failed:", error);
    }
  });
};
