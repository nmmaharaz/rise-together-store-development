// src/jobs/auditLog.job.ts
import cron                   from "node-cron";
import { deleteOldAuditLogs } from "../audit/audit.service";

export function startAuditLogCleanupJob(): void {
  // Runs every day at 2am
  cron.schedule("0 2 * * *", async () => {
    console.log("[AuditLog] Running cleanup job...");
    try {
      await deleteOldAuditLogs();
    } catch (err) {
      console.error("[AuditLog] Cleanup job failed:", err);
    }
  });

  console.log("[AuditLog] Cleanup job scheduled — runs daily at 2am");
}