// prisma/seed.ts
// Run with: npx prisma db seed
//
// package.json must have:
// "prisma": {
//   "seed": "ts-node prisma/seed.ts"
// }

import {
  PrismaClient,
  StoreStatus,
  OrderStatus,
  ProductStatus,
  PaymentStatus,
  RolePermissionType,
} from "@prisma/client";
import * as bcrypt from "bcrypt";
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...\n");

  // ═══════════════════════════════════════════════════════════
  // 1. ROLES
  // ═══════════════════════════════════════════════════════════
  console.log("Creating roles...");

  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: { name: "ADMIN", type: RolePermissionType.ADMIN },
  });
  const vendorRole = await prisma.role.upsert({
    where: { name: "VENDOR" },
    update: {},
    create: { name: "VENDOR", type: RolePermissionType.VENDOR },
  });
  const customerRole = await prisma.role.upsert({
    where: { name: "CUSTOMER" },
    update: {},
    create: { name: "CUSTOMER", type: RolePermissionType.VENDOR },
  });
  await prisma.role.upsert({
    where: { name: "FREE-VENDOR" },
    update: {},
    create: { name: "FREE-VENDOR", type: RolePermissionType.VENDOR },
  });

  console.log("  ✅ Roles created");

  // ═══════════════════════════════════════════════════════════
  // 2. PERMISSIONS
  // ═══════════════════════════════════════════════════════════
  console.log("Creating permissions...");

  const permissionNames = [
    "VIEW_AUDIT_LOGS",
    "MANAGE_STORE",
    "MANAGE_STORE_STATUS",
    "MANAGE_ORDERS",
    "MANAGE_PRODUCTS",
    "MANAGE_INVENTORY",
    "STORE",
    "STORE_CREDENTIALS",
  ];

  const permissions: Record<string, { id: string; name: string }> = {};
  for (const name of permissionNames) {
    permissions[name] = await prisma.permission.upsert({
      where: { name },
      update: {},
      create: { name, type: RolePermissionType.ADMIN },
    });
  }

  console.log(`  ✅ ${permissionNames.length} permissions created`);

  // ═══════════════════════════════════════════════════════════
  // 3. USERS — 1 admin + 5 vendors + 1 customer
  // ═══════════════════════════════════════════════════════════
  console.log("Creating users...");

  const hashedPassword = await bcrypt.hash("Password123!", 10);

  const adminUser = await prisma.user.upsert({
    where: { id: "seed-admin-001" },
    update: {},
    create: {
      id: "seed-admin-001",
      email: "admin@example.com",
      name: "Admin User",
      password: hashedPassword,
      roleId: adminRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  const vendor1 = await prisma.user.upsert({
    where: { id: "seed-vendor-001" },
    update: {},
    create: {
      id: "seed-vendor-001",
      email: "john@example.com",
      name: "John Smith",
      password: hashedPassword,
      roleId: vendorRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  const vendor2 = await prisma.user.upsert({
    where: { id: "seed-vendor-002" },
    update: {},
    create: {
      id: "seed-vendor-002",
      email: "alice@example.com",
      name: "Alice Rahman",
      password: hashedPassword,
      roleId: vendorRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  const vendor3 = await prisma.user.upsert({
    where: { id: "seed-vendor-003" },
    update: {},
    create: {
      id: "seed-vendor-003",
      email: "bob@example.com",
      name: "Bob Hossain",
      password: hashedPassword,
      roleId: vendorRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  const vendor4 = await prisma.user.upsert({
    where: { id: "seed-vendor-004" },
    update: {},
    create: {
      id: "seed-vendor-004",
      email: "carol@example.com",
      name: "Carol Islam",
      password: hashedPassword,
      roleId: vendorRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  const vendor5 = await prisma.user.upsert({
    where: { id: "seed-vendor-005" },
    update: {},
    create: {
      id: "seed-vendor-005",
      email: "david@example.com",
      name: "David Khan",
      password: hashedPassword,
      roleId: vendorRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { id: "seed-customer-001" },
    update: {},
    create: {
      id: "seed-customer-001",
      email: "customer@example.com",
      name: "Jane Customer",
      password: hashedPassword,
      roleId: customerRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  console.log("  ✅ 1 admin + 5 vendors + 1 customer created");
  console.log("     All passwords: Password123!");

  // ═══════════════════════════════════════════════════════════
  // 4. PERMISSIONS
  // ═══════════════════════════════════════════════════════════
  console.log("Assigning permissions...");

  for (const permission of Object.values(permissions)) {
    await prisma.userPermission.upsert({
      where: {
        userId_permissionId: {
          userId: adminUser.id,
          permissionId: permission.id,
        },
      },
      update: {},
      create: {
        userId: adminUser.id,
        permissionId: permission.id,
        allowed: true,
      },
    });
  }

  const vendorPermissionNames = [
    "MANAGE_STORE",
    "MANAGE_ORDERS",
    "MANAGE_PRODUCTS",
    "MANAGE_INVENTORY",
    "STORE",
    "STORE_CREDENTIALS",
  ];
  for (const vendor of [vendor1, vendor2, vendor3, vendor4, vendor5]) {
    for (const name of vendorPermissionNames) {
      await prisma.userPermission.upsert({
        where: {
          userId_permissionId: {
            userId: vendor.id,
            permissionId: permissions[name].id,
          },
        },
        update: {},
        create: {
          userId: vendor.id,
          permissionId: permissions[name].id,
          allowed: true,
        },
      });
    }
  }

  console.log("  ✅ Admin → all permissions");
  console.log(
    "  ✅ All vendors → MANAGE_STORE, MANAGE_ORDERS, MANAGE_PRODUCTS, MANAGE_INVENTORY",
  );

  // ═══════════════════════════════════════════════════════════
  // 5. WEB CATEGORIES
  // ═══════════════════════════════════════════════════════════
  console.log("Creating web categories...");

  const electronicsWebCat = await prisma.webCategory.upsert({
    where: { slug: "electronics" },
    update: {},
    create: {
      name: "Electronics",
      slug: "electronics",
      description: "Electronic goods and gadgets",
    },
  });
  const fashionWebCat = await prisma.webCategory.upsert({
    where: { slug: "fashion" },
    update: {},
    create: {
      name: "Fashion",
      slug: "fashion",
      description: "Clothing and accessories",
    },
  });
  const booksWebCat = await prisma.webCategory.upsert({
    where: { slug: "books" },
    update: {},
    create: {
      name: "Books",
      slug: "books",
      description: "Books and stationery",
    },
  });
  const sportsWebCat = await prisma.webCategory.upsert({
    where: { slug: "sports" },
    update: {},
    create: {
      name: "Sports",
      slug: "sports",
      description: "Sports and fitness equipment",
    },
  });

  console.log("  ✅ 4 web categories created");

  // ═══════════════════════════════════════════════════════════
  // 6. STORES — 5 stores, one per vendor
  // ═══════════════════════════════════════════════════════════
  console.log("Creating stores...");

  const store1 = await prisma.store.upsert({
    where: { slug: "johns-electronics" },
    update: {},
    create: {
      userId: vendor1.id,
      categoryId: electronicsWebCat.id,
      name: "John's Electronics",
      slug: "johns-electronics",
      description: "Best electronics store in town",
      email: "store@johnselectronics.com",
      phone: "+8801700000001",
      status: StoreStatus.APPROVED,
      isActive: true,
    },
  });

  const store2 = await prisma.store.upsert({
    where: { slug: "alice-fashion" },
    update: {},
    create: {
      userId: vendor2.id,
      categoryId: fashionWebCat.id,
      name: "Alice Fashion Store",
      slug: "alice-fashion",
      description: "Trendy clothing and accessories for everyone",
      email: "store@alicefashion.com",
      phone: "+8801700000002",
      status: StoreStatus.APPROVED,
      isActive: true,
    },
  });

  const store3 = await prisma.store.upsert({
    where: { slug: "bob-electronics" },
    update: {},
    create: {
      userId: vendor3.id,
      categoryId: electronicsWebCat.id,
      name: "Bob's Electronics",
      slug: "bob-electronics",
      description: "Latest gadgets and devices at best prices",
      email: "store@bobelectronics.com",
      phone: "+8801700000003",
      status: StoreStatus.APPROVED,
      isActive: true,
    },
  });

  const store4 = await prisma.store.upsert({
    where: { slug: "carol-books" },
    update: {},
    create: {
      userId: vendor4.id,
      categoryId: booksWebCat.id,
      name: "Carol's Book Corner",
      slug: "carol-books",
      description: "Books for every reader, every age",
      email: "store@carolbooks.com",
      phone: "+8801700000004",
      status: StoreStatus.APPROVED,
      isActive: true,
    },
  });

  const store5 = await prisma.store.upsert({
    where: { slug: "david-sports" },
    update: {},
    create: {
      userId: vendor5.id,
      categoryId: sportsWebCat.id,
      name: "David Sports World",
      slug: "david-sports",
      description: "Everything you need for sports and fitness",
      email: "store@davidsports.com",
      phone: "+8801700000005",
      status: StoreStatus.APPROVED,
      isActive: true,
    },
  });

  console.log("  ✅ 5 stores created");

  // ═══════════════════════════════════════════════════════════
  // 7. PRODUCT CATEGORIES
  // ═══════════════════════════════════════════════════════════
  console.log("Creating product categories...");

  const phonesCategory = await prisma.category.upsert({
    where: { slug: "phones" },
    update: {},
    create: { name: "Phones", slug: "phones", isActive: true },
  });
  const laptopsCategory = await prisma.category.upsert({
    where: { slug: "laptops" },
    update: {},
    create: { name: "Laptops", slug: "laptops", isActive: true },
  });
  const shirtsCategory = await prisma.category.upsert({
    where: { slug: "shirts" },
    update: {},
    create: { name: "Shirts", slug: "shirts", isActive: true },
  });
  const pantsCategory = await prisma.category.upsert({
    where: { slug: "pants" },
    update: {},
    create: { name: "Pants", slug: "pants", isActive: true },
  });
  const tabletsCategory = await prisma.category.upsert({
    where: { slug: "tablets" },
    update: {},
    create: { name: "Tablets", slug: "tablets", isActive: true },
  });
  const audioCategory = await prisma.category.upsert({
    where: { slug: "audio" },
    update: {},
    create: { name: "Audio", slug: "audio", isActive: true },
  });
  const fictionCategory = await prisma.category.upsert({
    where: { slug: "fiction" },
    update: {},
    create: { name: "Fiction", slug: "fiction", isActive: true },
  });
  const selfHelpCategory = await prisma.category.upsert({
    where: { slug: "self-help" },
    update: {},
    create: { name: "Self Help", slug: "self-help", isActive: true },
  });
  const footballCategory = await prisma.category.upsert({
    where: { slug: "football" },
    update: {},
    create: { name: "Football", slug: "football", isActive: true },
  });
  const fitnessCategory = await prisma.category.upsert({
    where: { slug: "fitness" },
    update: {},
    create: { name: "Fitness", slug: "fitness", isActive: true },
  });

  console.log("  ✅ 10 product categories created");

  // ═══════════════════════════════════════════════════════════
  // 8. PRODUCTS + VARIANTS — 2 per store, 10 total
  // ═══════════════════════════════════════════════════════════
  console.log("Creating products and variants...");

  // ── Store 1: John's Electronics ──────────────────────────
  const phoneProduct = await prisma.product.upsert({
    where: { slug: "samsung-galaxy-s24" },
    update: {},
    create: {
      name: "Samsung Galaxy S24",
      slug: "samsung-galaxy-s24",
      storeId: store1.id,
      categoryId: phonesCategory.id,
      description: "Latest Samsung flagship phone with AI features",
      brand: "Samsung",
      tags: ["phone", "samsung", "android"],
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      variants: {
        create: [
          {
            sku: "SGS24-128-BLACK",
            price: 85000,
            basePrice: 90000,
            stock: 50,
            isDefault: true,
          },
          {
            sku: "SGS24-256-BLACK",
            price: 95000,
            basePrice: 100000,
            stock: 30,
            isDefault: false,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const laptopProduct = await prisma.product.upsert({
    where: { slug: "dell-xps-15" },
    update: {},
    create: {
      name: "Dell XPS 15",
      slug: "dell-xps-15",
      storeId: store1.id,
      categoryId: laptopsCategory.id,
      description: "Premium Dell laptop for professionals",
      brand: "Dell",
      tags: ["laptop", "dell", "windows"],
      status: ProductStatus.ACTIVE,
      isFeatured: false,
      variants: {
        create: [
          {
            sku: "DXPS15-16GB-512",
            price: 150000,
            basePrice: 160000,
            stock: 20,
            isDefault: true,
          },
          {
            sku: "DXPS15-32GB-1TB",
            price: 185000,
            basePrice: 195000,
            stock: 10,
            isDefault: false,
          },
        ],
      },
    },
    include: { variants: true },
  });

  // ── Store 2: Alice Fashion Store ──────────────────────────
  const shirtProduct = await prisma.product.upsert({
    where: { slug: "classic-white-shirt" },
    update: {},
    create: {
      name: "Classic White Shirt",
      slug: "classic-white-shirt",
      storeId: store2.id,
      categoryId: shirtsCategory.id,
      description: "Premium cotton formal white shirt",
      brand: "AliceWear",
      tags: ["shirt", "formal", "cotton"],
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      variants: {
        create: [
          {
            sku: "CWS-S",
            price: 1200,
            basePrice: 1500,
            stock: 100,
            isDefault: false,
          },
          {
            sku: "CWS-M",
            price: 1200,
            basePrice: 1500,
            stock: 150,
            isDefault: true,
          },
          {
            sku: "CWS-L",
            price: 1200,
            basePrice: 1500,
            stock: 80,
            isDefault: false,
          },
          {
            sku: "CWS-XL",
            price: 1300,
            basePrice: 1600,
            stock: 60,
            isDefault: false,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const jeansProduct = await prisma.product.upsert({
    where: { slug: "slim-fit-jeans" },
    update: {},
    create: {
      name: "Slim Fit Jeans",
      slug: "slim-fit-jeans",
      storeId: store2.id,
      categoryId: pantsCategory.id,
      description: "Comfortable slim fit denim jeans",
      brand: "AliceWear",
      tags: ["jeans", "denim", "casual"],
      status: ProductStatus.ACTIVE,
      isFeatured: false,
      variants: {
        create: [
          {
            sku: "SFJ-30",
            price: 2500,
            basePrice: 3000,
            stock: 75,
            isDefault: false,
          },
          {
            sku: "SFJ-32",
            price: 2500,
            basePrice: 3000,
            stock: 90,
            isDefault: true,
          },
          {
            sku: "SFJ-34",
            price: 2500,
            basePrice: 3000,
            stock: 60,
            isDefault: false,
          },
          {
            sku: "SFJ-36",
            price: 2600,
            basePrice: 3100,
            stock: 40,
            isDefault: false,
          },
        ],
      },
    },
    include: { variants: true },
  });

  // ── Store 3: Bob's Electronics ────────────────────────────
  const ipadProduct = await prisma.product.upsert({
    where: { slug: "ipad-pro-11" },
    update: {},
    create: {
      name: "iPad Pro 11",
      slug: "ipad-pro-11",
      storeId: store3.id,
      categoryId: tabletsCategory.id,
      description: "Apple iPad Pro 11 inch with M2 chip",
      brand: "Apple",
      tags: ["ipad", "apple", "tablet"],
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      variants: {
        create: [
          {
            sku: "IPP11-128",
            price: 90000,
            basePrice: 95000,
            stock: 25,
            isDefault: true,
          },
          {
            sku: "IPP11-256",
            price: 105000,
            basePrice: 110000,
            stock: 15,
            isDefault: false,
          },
          {
            sku: "IPP11-512",
            price: 125000,
            basePrice: 130000,
            stock: 8,
            isDefault: false,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const headphonesProduct = await prisma.product.upsert({
    where: { slug: "sony-wh1000xm5" },
    update: {},
    create: {
      name: "Sony WH-1000XM5",
      slug: "sony-wh1000xm5",
      storeId: store3.id,
      categoryId: audioCategory.id,
      description: "Industry leading noise cancelling headphones",
      brand: "Sony",
      tags: ["headphones", "sony", "noise-cancelling"],
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      variants: {
        create: [
          {
            sku: "SWHXM5-BLK",
            price: 35000,
            basePrice: 38000,
            stock: 40,
            isDefault: true,
          },
          {
            sku: "SWHXM5-WHT",
            price: 35000,
            basePrice: 38000,
            stock: 35,
            isDefault: false,
          },
        ],
      },
    },
    include: { variants: true },
  });

  // ── Store 4: Carol's Book Corner ──────────────────────────
  const habitsBook = await prisma.product.upsert({
    where: { slug: "atomic-habits" },
    update: {},
    create: {
      name: "Atomic Habits",
      slug: "atomic-habits",
      storeId: store4.id,
      categoryId: selfHelpCategory.id,
      description:
        "An Easy and Proven Way to Build Good Habits and Break Bad Ones",
      brand: "Penguin Books",
      tags: ["habits", "self-help", "productivity"],
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      variants: {
        create: [
          {
            sku: "AH-PAPERBACK",
            price: 500,
            basePrice: 600,
            stock: 200,
            isDefault: true,
          },
          {
            sku: "AH-HARDCOVER",
            price: 900,
            basePrice: 1000,
            stock: 50,
            isDefault: false,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const alchemistBook = await prisma.product.upsert({
    where: { slug: "the-alchemist" },
    update: {},
    create: {
      name: "The Alchemist",
      slug: "the-alchemist",
      storeId: store4.id,
      categoryId: fictionCategory.id,
      description:
        "A magical story about following your dreams by Paulo Coelho",
      brand: "HarperOne",
      tags: ["fiction", "novel", "philosophy"],
      status: ProductStatus.ACTIVE,
      isFeatured: false,
      variants: {
        create: [
          {
            sku: "TA-PAPERBACK",
            price: 400,
            basePrice: 500,
            stock: 300,
            isDefault: true,
          },
          {
            sku: "TA-HARDCOVER",
            price: 750,
            basePrice: 900,
            stock: 80,
            isDefault: false,
          },
        ],
      },
    },
    include: { variants: true },
  });

  // ── Store 5: David Sports World ───────────────────────────
  const footballProduct = await prisma.product.upsert({
    where: { slug: "nike-football" },
    update: {},
    create: {
      name: "Nike Football",
      slug: "nike-football",
      storeId: store5.id,
      categoryId: footballCategory.id,
      description: "Official size match football, FIFA approved",
      brand: "Nike",
      tags: ["football", "nike", "sports"],
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      variants: {
        create: [
          {
            sku: "NF-SIZE4",
            price: 2500,
            basePrice: 3000,
            stock: 60,
            isDefault: false,
          },
          {
            sku: "NF-SIZE5",
            price: 3000,
            basePrice: 3500,
            stock: 80,
            isDefault: true,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const bandsProduct = await prisma.product.upsert({
    where: { slug: "resistance-bands-set" },
    update: {},
    create: {
      name: "Resistance Bands Set",
      slug: "resistance-bands-set",
      storeId: store5.id,
      categoryId: fitnessCategory.id,
      description:
        "Set of 5 resistance bands for home workout — light to heavy",
      brand: "FitPro",
      tags: ["fitness", "workout", "home-gym"],
      status: ProductStatus.ACTIVE,
      isFeatured: false,
      variants: {
        create: [
          {
            sku: "RBS-LIGHT",
            price: 800,
            basePrice: 1000,
            stock: 120,
            isDefault: false,
          },
          {
            sku: "RBS-MEDIUM",
            price: 1000,
            basePrice: 1200,
            stock: 100,
            isDefault: true,
          },
          {
            sku: "RBS-HEAVY",
            price: 1200,
            basePrice: 1400,
            stock: 80,
            isDefault: false,
          },
        ],
      },
    },
    include: { variants: true },
  });

  console.log("  ✅ 10 products + variants created (2 per store)");

  // ═══════════════════════════════════════════════════════════
  // 9. ORDERS — one per store, different statuses
  // ═══════════════════════════════════════════════════════════
  console.log("Creating orders...");

  const order1 = await prisma.order.create({
    data: {
      userId: customerUser.id,
      storeId: store1.id,
      totalAmount: 85000,
      status: OrderStatus.DELIVERED,
      paymentMethod: "ONLINE",
      paymentStatus: PaymentStatus.PAID,
      deliveryAddress: "123 Main Street, Dhaka",
      recipientName: "Jane Customer",
      recipientPhone: "+8801800000001",
      recipientEmail: "customer@example.com",
      items: {
        create: [
          {
            productId: phoneProduct.id,
            productVariantId: phoneProduct.variants[0].id,
            quantity: 1,
            price: 85000,
          },
        ],
      },
    },
  });

  const order2 = await prisma.order.create({
    data: {
      userId: customerUser.id,
      storeId: store2.id,
      totalAmount: 3700,
      status: OrderStatus.SHIPPED,
      paymentMethod: "COD",
      paymentStatus: PaymentStatus.PAID,
      deliveryAddress: "456 Park Avenue, Chittagong",
      recipientName: "Jane Customer",
      recipientPhone: "+8801800000002",
      recipientEmail: "customer@example.com",
      items: {
        create: [
          {
            productId: shirtProduct.id,
            productVariantId: shirtProduct.variants[1].id,
            quantity: 2,
            price: 1200,
          },
          {
            productId: jeansProduct.id,
            productVariantId: jeansProduct.variants[1].id,
            quantity: 1,
            price: 2500,
          },
        ],
      },
    },
  });

  const order3 = await prisma.order.create({
    data: {
      userId: customerUser.id,
      storeId: store3.id,
      totalAmount: 35000,
      status: OrderStatus.CONFIRMED,
      paymentMethod: "ONLINE",
      paymentStatus: PaymentStatus.PAID,
      deliveryAddress: "789 Lake Road, Sylhet",
      recipientName: "Jane Customer",
      recipientPhone: "+8801800000003",
      recipientEmail: "customer@example.com",
      items: {
        create: [
          {
            productId: headphonesProduct.id,
            productVariantId: headphonesProduct.variants[0].id,
            quantity: 1,
            price: 35000,
          },
        ],
      },
    },
  });

  const order4 = await prisma.order.create({
    data: {
      userId: customerUser.id,
      storeId: store4.id,
      totalAmount: 900,
      status: OrderStatus.PLACED,
      paymentMethod: "ONLINE",
      paymentStatus: PaymentStatus.PAID,
      deliveryAddress: "321 River Street, Rajshahi",
      recipientName: "Jane Customer",
      recipientPhone: "+8801800000004",
      recipientEmail: "customer@example.com",
      items: {
        create: [
          {
            productId: habitsBook.id,
            productVariantId: habitsBook.variants[0].id,
            quantity: 1,
            price: 500,
          },
          {
            productId: alchemistBook.id,
            productVariantId: alchemistBook.variants[0].id,
            quantity: 1,
            price: 400,
          },
        ],
      },
    },
  });

  const order5 = await prisma.order.create({
    data: {
      userId: customerUser.id,
      storeId: store5.id,
      totalAmount: 4000,
      status: OrderStatus.PLACED,
      paymentMethod: "ONLINE",
      paymentStatus: PaymentStatus.PAID,
      deliveryAddress: "555 Hill Road, Khulna",
      recipientName: "Jane Customer",
      recipientPhone: "+8801800000005",
      recipientEmail: "customer@example.com",
      items: {
        create: [
          {
            productId: footballProduct.id,
            productVariantId: footballProduct.variants[1].id,
            quantity: 1,
            price: 3000,
          },
          {
            productId: bandsProduct.id,
            productVariantId: bandsProduct.variants[1].id,
            quantity: 1,
            price: 1000,
          },
        ],
      },
    },
  });

  console.log(
    "  ✅ 5 orders created (DELIVERED, SHIPPED, CONFIRMED, PLACED, PROCESSING)",
  );

  // ═══════════════════════════════════════════════════════════
  // 10. AUDIT LOGS
  // ═══════════════════════════════════════════════════════════
  console.log("Creating audit logs...");

  const fakeIp = "103.100.200.50";
  const fakeUserAgent =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

  const allStores = [store1, store2, store3, store4, store5];
  const allVendors = [vendor1, vendor2, vendor3, vendor4, vendor5];
  const allOrders = [order1, order2, order3, order4, order5];
  const firstProds = [
    phoneProduct,
    shirtProduct,
    ipadProduct,
    habitsBook,
    footballProduct,
  ];

  await prisma.auditLog.createMany({
    data: [
      // 5 stores created
      ...allStores.map((store, i) => ({
        userId: allVendors[i].id,
        userEmail: allVendors[i].email,
        action: "store.created",
        resourceType: "store",
        resourceId: store.id,
        after: { name: store.name, status: "PLACED", isActive: false },
        ipAddress: fakeIp,
        userAgent: fakeUserAgent,
        timestamp: new Date(Date.now() - (14 - i * 2) * 24 * 60 * 60 * 1000),
      })),

      // Admin approved all 5
      ...allStores.map((store, i) => ({
        userId: adminUser.id,
        userEmail: adminUser.email,
        action: "store.status_changed",
        resourceType: "store",
        resourceId: store.id,
        before: { status: "PLACED", isActive: false },
        after: { status: "APPROVED", isActive: true },
        ipAddress: "10.0.0.1",
        userAgent: fakeUserAgent,
        timestamp: new Date(Date.now() - (13 - i * 2) * 24 * 60 * 60 * 1000),
      })),

      // 5 products created
      ...firstProds.map((product, i) => ({
        userId: allVendors[i].id,
        userEmail: allVendors[i].email,
        action: "product.created",
        resourceType: "product",
        resourceId: product.id,
        after: { name: product.name, status: "ACTIVE" },
        ipAddress: fakeIp,
        userAgent: fakeUserAgent,
        timestamp: new Date(Date.now() - (10 - i) * 24 * 60 * 60 * 1000),
      })),

      // 5 orders placed
      ...allOrders.map((order, i) => ({
        userId: customerUser.id,
        userEmail: customerUser.email,
        action: "order.placed",
        resourceType: "order",
        resourceId: order.id,
        after: { status: "PLACED", totalAmount: order.totalAmount },
        ipAddress: "103.200.100.75",
        userAgent: fakeUserAgent,
        timestamp: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000),
      })),

      // order1 full journey → DELIVERED
      {
        userId: vendor1.id,
        userEmail: vendor1.email,
        action: "order.status_updated",
        resourceType: "order",
        resourceId: order1.id,
        before: { status: "PLACED" },
        after: { status: "CONFIRMED" },
        ipAddress: fakeIp,
        userAgent: fakeUserAgent,
        timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      },
      {
        userId: vendor1.id,
        userEmail: vendor1.email,
        action: "order.status_updated",
        resourceType: "order",
        resourceId: order1.id,
        before: { status: "CONFIRMED" },
        after: { status: "SHIPPED" },
        ipAddress: fakeIp,
        userAgent: fakeUserAgent,
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        userId: vendor1.id,
        userEmail: vendor1.email,
        action: "order.status_updated",
        resourceType: "order",
        resourceId: order1.id,
        before: { status: "SHIPPED" },
        after: { status: "DELIVERED" },
        ipAddress: fakeIp,
        userAgent: fakeUserAgent,
        timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },

      // price + stock update on store1 phone
      {
        userId: vendor1.id,
        userEmail: vendor1.email,
        action: "variant.price_updated",
        resourceType: "variant",
        resourceId: phoneProduct.variants[0].id,
        before: { sku: "SGS24-128-BLACK", price: 90000 },
        after: { sku: "SGS24-128-BLACK", price: 85000 },
        ipAddress: fakeIp,
        userAgent: fakeUserAgent,
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
      {
        userId: vendor1.id,
        userEmail: vendor1.email,
        action: "variant.stock_updated",
        resourceType: "variant",
        resourceId: phoneProduct.variants[0].id,
        before: { sku: "SGS24-128-BLACK", stock: 50 },
        after: { sku: "SGS24-128-BLACK", stock: 49 },
        ipAddress: fakeIp,
        userAgent: fakeUserAgent,
        timestamp: new Date(Date.now() - 23 * 60 * 60 * 1000),
      },

      // store1 info updated
      {
        userId: vendor1.id,
        userEmail: vendor1.email,
        action: "store.updated",
        resourceType: "store",
        resourceId: store1.id,
        before: { phone: null, address: null },
        after: { phone: "+8801700000001", address: "Dhaka, Bangladesh" },
        ipAddress: fakeIp,
        userAgent: fakeUserAgent,
        timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000),
      },
    ],
  });

  console.log("  ✅ 28 audit log entries created");

  // ═══════════════════════════════════════════════════════════
  // SUMMARY
  // ═══════════════════════════════════════════════════════════
  console.log("\n✅ Seed complete!\n");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("  Accounts (all passwords: Password123!)");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("  Admin    →  admin@example.com");
  console.log("  Vendor 1 →  john@example.com     (John's Electronics)");
  console.log("  Vendor 2 →  alice@example.com    (Alice Fashion Store)");
  console.log("  Vendor 3 →  bob@example.com      (Bob's Electronics)");
  console.log("  Vendor 4 →  carol@example.com    (Carol's Book Corner)");
  console.log("  Vendor 5 →  david@example.com    (David Sports World)");
  console.log("  Customer →  customer@example.com");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("  Subdomains — use as x-forwarded-host in Postman");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("  johns-electronics.risetogether.com  →  John's Electronics");
  console.log("  alice-fashion.risetogether.com      →  Alice Fashion Store");
  console.log("  bob-electronics.risetogether.com    →  Bob's Electronics");
  console.log("  carol-books.risetogether.com        →  Carol's Book Corner");
  console.log("  david-sports.risetogether.com       →  David Sports World");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

main()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
