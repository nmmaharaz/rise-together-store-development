// prisma/seeds/domains.seed.ts
import { prisma }                  from "../../src/app/lib/prisma";
import { DomainType, DomainStatus,} from "@prisma/client";

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);

const STORE_DOMAIN_MAP: Record<string, string> = {
  "johns-electronics": "johns-electronics",
  "alice-fashion":     "alice-fashion",
  "bob-electronics":   "bob-electronics",
  "carol-books":       "carol-books",
  "david-sports":      "david-sports",
};

export async function seedDomains(): Promise<void> {
  console.log("Creating store domains...");

  const slugs  = Object.keys(STORE_DOMAIN_MAP);
  const stores = await prisma.store.findMany({
    where: {
      slug:      { in: slugs },
      isDeleted: false,
    },
    select: {
      id:   true,
      slug: true,
      name: true,
    },
  });

  if (stores.length === 0) {
    console.log("  ⚠️  No stores found — run stores.seed.ts first");
    return;
  }

  const foundSlugs   = stores.map(s => s.slug);
  const missingSlugs = slugs.filter(s => !foundSlugs.includes(s));

  if (missingSlugs.length > 0) {
    console.log(`  ⚠️  No store found for slugs: ${missingSlugs.join(", ")}`);
  }
// ✅ Give everyone a subdomain first
for (const store of stores) {
  const subdomain = STORE_DOMAIN_MAP[store.slug];

  await prisma.storeDomain.upsert({
    where:  { subdomain },
    update: { isVerified: true, status: DomainStatus.ACTIVE },
    create: {
      storeId:    store.id,
      type:       DomainType.SUBDOMAIN,
      subdomain,
      isVerified: true,
      status:     DomainStatus.ACTIVE,
    },
  });

  console.log(`  ✅ ${store.name.padEnd(25)} →  x-forwarded-host: ${subdomain}.risetogether.com`);
}

// ✅ switch 2 vendors to custom domain
const SWITCHED_TO_CUSTOM: Record<string, string> = {
  "alice-fashion":   "alice-fashion.com",
  "bob-electronics": "bob-electronics.com",
};

for (const store of stores) {
  const customDomain = SWITCHED_TO_CUSTOM[store.slug];
  if (!customDomain) continue;

  // Delete subdomain row first
  await prisma.storeDomain.deleteMany({
    where: { storeId: store.id, type: DomainType.SUBDOMAIN },
  });

  // Then create custom domain row
  await prisma.storeDomain.upsert({
    where:  { customDomain },
    update: { isVerified: true, status: DomainStatus.ACTIVE },
    create: {
      storeId:      store.id,
      type:         DomainType.CUSTOM,
      customDomain,
      isVerified:   true,
      status:       DomainStatus.ACTIVE,
    },
  });

  console.log(`  🔄 ${store.name.padEnd(25)} switched →  x-forwarded-host: ${customDomain}`);
}

  console.log("Domain seed completed successfully!");
}

seedDomains()
  .catch((err) => {
    console.error("❌ Domain seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });