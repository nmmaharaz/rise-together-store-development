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
  // 1️⃣ Find existing store
  const store = await prisma.store.findFirst();
  if (!store) {
    throw new Error("❌ No store found. Create a store first.");
  }

  // 2️⃣ Find existing category
  const category = await prisma.category.findFirst();
  if (!category) {
    throw new Error("❌ No category found. Create a category first.");
  }

  const products = [];

  for (let i = 1; i <= 100000; i++) {
    products.push({
      name: `Product ${i}`,
      slug: `product-${i}`,
      tags: ["fake", "seed"],
      storeId: store.id,
      categoryId: category.id,
      brand: "DemoBrand",
      description: "Seeded product for redis performance testing",
      // productData: {
      //   price: Math.floor(Math.random() * 5000),
      //   stock: Math.floor(Math.random() * 100),
      // },
    });
  }

  await prisma.product.createMany({
    data: products,
    skipDuplicates: true,
  });

  console.log("✅ 1lac products inserted successfully");
}

main()
  .catch((e) => {
    console.error("❌ Full error:", JSON.stringify(e, null, 2));
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });