// src/audit/audit.service.ts
// import { prisma } from "../lib/prisma";
import { prisma } from "../../lib/prisma";
import { SaveAuditLogInput } from "./audit.types";

// Fields that must NEVER appear in audit logs
const SENSITIVE_FIELDS = [
  "password",
  "passwordResetCode",
  "emailVerificationToken",
  "token",
  "secret",
  "apiKey",
  "apiSecret",
  "credentials",   // StoreGatewayCredential.credentials
  "accessToken",   // CourierToken
  "refreshToken",
];

function scrub(obj: Record<string, any>): Record<string, any> {
  if (!obj) return obj;
  return Object.fromEntries(
    Object.entries(obj).map(([key, val]) =>
      SENSITIVE_FIELDS.includes(key) ? [key, "***REDACTED***"] : [key, val]
    )
  );
}

// ─── Write ────────────────────────────────────────────────────────────────────
// Never throws. A broken audit log must never crash the main request.
export async function saveAuditLog(input: SaveAuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId:       input.userId,
        userEmail:    input.userEmail,
        action:       input.action,
        resourceType: input.resourceType,
        resourceId:   input.resourceId,
        before:       input.before ? scrub(input.before) : undefined,
        after:        input.after  ? scrub(input.after)  : undefined,
        ipAddress:    input.ipAddress,
        userAgent:    input.userAgent,
      },
    });
  } catch (err) {
    console.error("[AuditLog] Failed to save:", err);
  }
}

// ─── Read (used by audit.routes.ts) ──────────────────────────────────────────

// Full history of one specific resource e.g. one store, one order
export async function getLogsByResource(resourceType: string, resourceId: string) {
  return prisma.auditLog.findMany({
    where:   { resourceType, resourceId },
    orderBy: { timestamp: "desc" },
  });
}

// All actions by one user
export async function getLogsByUser(userId: string, limit = 50) {
  return prisma.auditLog.findMany({
    where:   { userId },
    orderBy: { timestamp: "desc" },
    take:    limit,
  });
}

// All actions of a specific type e.g. all "store.deleted" events
export async function getLogsByAction(action: string, limit = 100) {
  return prisma.auditLog.findMany({
    where:   { action },
    orderBy: { timestamp: "desc" },
    take:    limit,
  });
}
// src/audit/audit.service.ts — add this function
export async function deleteOldAuditLogs(): Promise<void> {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const result = await prisma.auditLog.deleteMany({
    where: {
      timestamp: { lt: sevenDaysAgo },
    },
  });

  console.log(`[AuditLog] Deleted ${result.count} old entries`);
}

// Admin dashboard — recent logs across everything with optional filters
export async function getRecentLogs(filters: {
  resourceType?: string;
  action?:       string;
  userId?:       string;
  limit?:        number;
  page?:         number;
}) {
  const limit = filters.limit ?? 50;
  const page  = filters.page  ?? 1;

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where: {
        ...(filters.resourceType && { resourceType: filters.resourceType }),
        ...(filters.action       && { action:       filters.action }),
        ...(filters.userId       && { userId:        filters.userId }),
      },
      orderBy: { timestamp: "desc" },
      take:    limit,
      skip:    (page - 1) * limit,
    }),
    prisma.auditLog.count({
      where: {
        ...(filters.resourceType && { resourceType: filters.resourceType }),
        ...(filters.action       && { action:       filters.action }),
        ...(filters.userId       && { userId:        filters.userId }),
      },
    }),
  ]);

  return { logs, total, page, limit };
}