// src/middleware/resolveStore.middleware.ts
//
// Resolves which store a request belongs to.
// Runs on ALL auth routes.
//ecommerce-builder-olive.vercel.app
// Three outcomes:
//   1. risetogether.com          → req.store = null  (platform user)
//   2. food.risetogether.com     → req.store = { id, name } (store customer via subdomain)
//   3. food.com                  → req.store = { id, name } (store customer via custom domain)
//   4. unknown host              → 404

import { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";
import { DomainStatus } from "@prisma/client";

const PLATFORM_DOMAINS = (process.env.PLATFORM_DOMAINS || "risetogetherbd.shop")
  .split(",")
  .map(d => d.trim());

// "food.risetogether.com" → "food"
// "risetogether.com"      → null (it IS the platform)
// "food.com"              → null (not a platform subdomain)
function extractSubdomain(host: string): string | null {
  const cleanHost = host.split(":")[0];

  const matchedDomain = PLATFORM_DOMAINS.find(domain =>
    cleanHost.endsWith(`.${domain}`)
  );

  if (!matchedDomain) return null;

  const subdomain = cleanHost.replace(`.${matchedDomain}`, "");
  if (!subdomain || subdomain === "www") return null;

  return subdomain;
}

function isPlatformDomain(host: string): boolean {
  const cleanHost = host.split(":")[0];
  return PLATFORM_DOMAINS.some(
    domain => cleanHost === domain || cleanHost === `www.${domain}`
  );
}

export async function resolveStore(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawHost =
      (req.headers["x-forwarded-host"] as string) ||
      (req.headers["host"] as string);

    if (!rawHost) {
      res.status(400).json({
        success: false,
        message: "Host header missing.",
      });
      return;
    }

    const host = rawHost.split(":")[0]; 

    if (!host) {
      res.status(400).json({
        success: false,
        message: "Host header missing.",
      });
      return;
    }

    // ── Case 1: Platform domain itself ────────────────────────────────────────
    // risetogether.com or www.risetogether.com
    // → platform user, no store context needed
    if (isPlatformDomain(host)) {
      req.store = null;
      next();
      return;
    }

    // ── Case 2 & 3: Subdomain or custom domain ────────────────────────────────
    // food.risetogether.com → subdomain = "food"
    // food.com              → subdomain = null → check customDomain column
    const subdomain = extractSubdomain(host);

    const whereConditions = subdomain
      ? [
          { subdomain, status: DomainStatus.ACTIVE },
          { customDomain: host, status: DomainStatus.ACTIVE },
        ]
      : [{ customDomain: host, status: DomainStatus.ACTIVE }];

    const storeDomain = await prisma.storeDomain.findFirst({
      where: { OR: whereConditions },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            isActive: true,
            isDeleted: true,
          },
        },
      },
    });

    // ── Case 4: Unknown host ──────────────────────────────────────────────────
    if (!storeDomain || !storeDomain.store) {
      res.status(404).json({
        success: false,
        message: "Store not found.",
      });
      return;
    }

    if (!storeDomain.store.isActive || storeDomain.store.isDeleted) {
      res.status(403).json({
        success: false,
        message: "This store is not currently active.",
      });
      return;
    }

    // ✅ Store customer — attach store to req
    req.store = {
      id: storeDomain.store.id,
      subdomain: subdomain as string,
      name: storeDomain.store.name,
    };

    next();
  } catch (err) {
    next(err);
  }
}
