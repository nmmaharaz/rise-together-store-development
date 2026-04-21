import { mailTransporter } from "./mailer";
import config from "../app/config";

type BulkItem = {
  to: string;
  subject: string;
  html: string;
};

type BulkResult = {
  total: number;
  sent: number;
  failed: number;
  details: Array<{
    to: string;
    ok: boolean;
    messageId?: string;
    accepted?: string[];
    rejected?: string[];
    error?: string;
  }>;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function sendBulkEmail(
  items: BulkItem[],
  opts?: { concurrency?: number; delayMs?: number }
): Promise<BulkResult> {
  const concurrency = opts?.concurrency ?? 5; 
  const delayMs = opts?.delayMs ?? 150;       

  const details: BulkResult["details"] = [];
  let idx = 0;

  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      const it = items[current];

      try {
        const info = await mailTransporter.sendMail({
          from: process.env.EMAIL_FROM || config.email_from || config.email_user,
          to: it.to,
          subject: it.subject,
          html: it.html,
        });

        details.push({
          to: it.to,
          ok: true,
          messageId: info.messageId,
          accepted: (info as any).accepted,
          rejected: (info as any).rejected,
        });
      } catch (e: any) {
        details.push({
          to: it.to,
          ok: false,
          error: e?.message || "Send failed",
        });
      }

      if (delayMs) await sleep(delayMs);
    }
  }

  // concurrency workers
  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const sent = details.filter((d) => d.ok).length;
  const failed = details.length - sent;

  return { total: items.length, sent, failed, details };
}