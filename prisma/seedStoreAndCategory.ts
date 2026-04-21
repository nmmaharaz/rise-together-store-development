import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {


  // 1️⃣ Create ROLE first (User depends on it)
const role = await prisma.role.upsert({
  where: { name: "STORE_OWNER" },
  update: {},
  create: { name: "STORE_OWNER" },
});

// 2️⃣ Create USER
const user = await prisma.user.upsert({
  where: { email: "owner@risetogether.com" },
  update: {},
  create: {
    email: "owner@risetogether.com",
    name: "Rise Together Owner",
    password: "hashed-password-here",
    roleId: role.id,
    emailVerified: true,
  },
});

console.log("✅ User created:", user.id);


  // 1️⃣ Create CATEGORY FIRST (no dependencies)
  const webCategory  = await prisma.webCategory.upsert({
    where: { slug: "general-products" },
    update: {},
    create: {
      name: "General Products",
      slug: "general-products",
      description: "General product category",
    },
  });

  console.log("✅ web Category  created:", webCategory);

  // 2️⃣ Create STORE SECOND (depends on category)
  const store = await prisma.store.upsert({
  where: { slug: "rise-together-store" },
  update: {},
  create: {
    userId: user.id,            // ✅ use the actual created user
    categoryId: webCategory.id,
    name: "Rise Together Store",
    slug: "rise-together-store",
    description: "Main store for Rise Together",
    isActive: true,
    status: "PENDING",
  },
});

  console.log("✅ Store created:", store);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });