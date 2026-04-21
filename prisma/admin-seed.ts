// ============================================
// FILE: prisma/admin-seed.ts
// PURPOSE: Seed data for Super Admin Dashboard
// RUN: npx tsx prisma/admin-seed.ts
// ============================================

import {
  PrismaClient,
  StoreStatus,
  OrderStatus,
  PaymentStatus,
  paymentMethod,
} from "@prisma/client";
import bcrypt from "bcrypt";

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting admin seed...");

  // Clear existing data (optional - comment out if you want to keep existing data)
  console.log("🗑️  Clearing existing data...");
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.variantAttribute.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.attributeValue.deleteMany();
  await prisma.attribute.deleteMany();
  await prisma.productMedia.deleteMany();
  await prisma.product.deleteMany();
  await prisma.storeDomain.deleteMany();
  await prisma.subscriptionFeature.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.subscriptionPlan.deleteMany();
  await prisma.userPermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.category.deleteMany();
  await prisma.webCategory.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.userPermission.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.store.deleteMany();

  console.log("✅ Cleared existing data");

  // ==========================================
  // 1. CREATE ROLES
  // ==========================================
  console.log("📝 Creating roles...");

  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: {
      name: "ADMIN",
      type: "ADMIN"
    },
  });

  const vendorRole = await prisma.role.upsert({
    where: { name: "VENDOR" },
    update: {},
    create: {
      name: "VENDOR",
      type: "VENDOR"
    },
  });

  const customerRole = await prisma.role.upsert({
    where: { name: "CUSTOMER" },
    update: {},
    create: {
      name: "CUSTOMER",
      type: "CUSTOMER"
    },
  });

  console.log("✅ Roles created");

  // ==========================================
  // 2. CREATE SUBSCRIPTION PLANS
  // ==========================================
  console.log("💳 Creating subscription plans...");

  const freePlan = await prisma.subscriptionPlan.upsert({
    where: { title: "Free" },
    update: {},
    create: {
      title: "Free",
      description: "Perfect for getting started",
      price: 0,
      duration: 12,
      isActive: true,

      features: {
        create: [
          {
            feature: "Explore our 4 free subdomains",
          },
          {
            feature: "Free access to academy",
          },
          {
            feature: "Dashboard access",
          },
        ],
      },
    },
  });

  const basicPlan = await prisma.subscriptionPlan.upsert({
    where: { title: "Basic" },
    update: {},
    create: {
      title: "Basic",
      description: "For growing businesses",
      price: 500,
      duration: 1,
      isActive: true,

      features: {
        create: [
          {
            feature: "Up to 100 products",
          },
          {
            feature: "Up to 500 monthly orders",
          },
          {
            feature: "Basic analytics dashboard",
          },
          {
            feature: "Email + Chat support",
          },
        ],
      },
    },
  });

  const proPlan = await prisma.subscriptionPlan.upsert({
    where: { title: "Pro" },
    update: {},
    create: {
      title: "Pro",
      description: "For established businesses",
      price: 2000,
      duration: 1,
      isActive: true,

      features: {
        create: [
          {
            feature: "Up to 1000 products",
          },
          {
            feature: "Up to 5000 monthly orders",
          },
          {
            feature: "Advanced analytics & reports",
          },
          {
            feature: "Custom domain support",
          },
          {
            feature: "24/7 Priority support",
          },
        ],
      },
    },
  });

  const enterprisePlan = await prisma.subscriptionPlan.upsert({
    where: { title: "Enterprise" },
    update: {},
    create: {
      title: "Enterprise",
      description: "For large-scale operations",
      price: 10000,
      duration: 12,
      isActive: true,

      features: {
        create: [
          {
            feature: "Unlimited products",
          },
          {
            feature: "Unlimited monthly orders",
          },
          {
            feature: "Full analytics suite",
          },
          {
            feature: "Custom domain included",
          },
          {
            feature: "Dedicated account manager",
          },
        ],
      },
    },
  });
  console.log("Seeded:", enterprisePlan.title);
  console.log("✅ Subscription plans created");

  // ==========================================
  // 3. CREATE ADMIN USER
  // ==========================================
  console.log("👤 Creating admin user...");

  const hashedPassword = await bcrypt.hash("ChangeMe12345!", 10);

  const category = await prisma.webCategory.create({
  data: {
    name: "Admin Category",
    slug: "admin-category",
  },
});

const adminUser = await prisma.user.create({
  data: {
    name: "Super Admin",
    email: "admin@ecommerce.com",
    password: hashedPassword,
    roleId: adminRole.id,
    isActive: true,
  },
});
const adminStore = await prisma.store.create({
  data: {
    name: "Admin Store",
    slug: "admin-store",
    categoryId: category.id,
    userId: adminUser.id,
  },
});

  console.log("✅ Admin user created: admin@ecommerce.com / ChangeMe12345!");

  // ==========================================
  // 6. CREATE CATEGORIES
  // ==========================================
  console.log("📂 Creating categories...");

  const webCategories = [
    { name: "Electronics", slug: "electronics" },
    { name: "Fashion", slug: "fashion" },
    { name: "Books", slug: "books" },
    { name: "Beauty", slug: "beauty" },
    { name: "Sports", slug: "sports" },
    { name: "Home & Living", slug: "home-living" },
  ];

  const categoryRecords: Record<string, any> = {};
  for (const cat of webCategories) {
    const category = await prisma.webCategory.upsert({
      where: { slug: cat.slug },
      update: {}, // do nothing if exists
      create: {
        name: cat.name,
        slug: cat.slug,
      },
    });
    categoryRecords[cat.slug] = category;
  }

  console.log("✅ web Categories created");

  // ✅ Debug
  const dbCategories = await prisma.webCategory.findMany(); // ✅ Changed
  console.log("WebCategories in database:", dbCategories.length);
  console.log(
    "Category details:",
    dbCategories.map((c) => ({ id: c.id, slug: c.slug })),
  );

  // ==========================================
  // 4. CREATE VENDOR USERS WITH STORES
  // ==========================================
  console.log("🏪 Creating vendor users and stores...");

  const vendors = [
    {
      name: "Md. Karim Hossain",
      email: "karim@vendor.com",
      phone: "+8801711222222",
      storeName: "Karim Electronics",
      storeDescription: "Premium electronics and gadgets",
      status: "APPROVED", // Approved
      plan: proPlan,
      categorySlug: "electronics",
      // categoryId: storeCategories['Karim Electronics'],
    },
    {
      name: "Fatema Begum",
      email: "fatema@vendor.com",
      phone: "+8801711333333",
      storeName: "Fatema Fashion House",
      storeDescription: "Traditional and modern clothing",
      status: "APPROVED",
      plan: basicPlan,
      categorySlug: "fashion",
      // categoryId: storeCategories['Fatema Fashion House'],
    },
    {
      name: "Rahim Ahmed",
      email: "rahim@vendor.com",
      phone: "+8801711444444",
      storeName: "Rahim Books & Stationery",
      storeDescription: "Books, stationery, and educational materials",
      status: "APPROVED",
      plan: basicPlan,
      categorySlug: "books",
      // categoryId: storeCategories['Rahim Books & Stationery'],
    },
    {
      name: "Nasrin Akter",
      email: "nasrin@vendor.com",
      phone: "+8801711555555",
      storeName: "Nasrin Beauty Care",
      storeDescription: "Beauty products and cosmetics",
      status: "PENDING", // Waiting approval
      plan: freePlan,
      categorySlug: "beauty",
      // categoryId: storeCategories['Nasrin Beauty Care'],
    },
    {
      name: "Jamal Uddin",
      email: "jamal@vendor.com",
      phone: "+8801711666666",
      storeName: "Jamal Sports Zone",
      storeDescription: "Sports equipment and fitness gear",
      status: "PENDING",
      plan: freePlan,
      categorySlug: "sports",
      // categoryId: storeCategories['Jamal Sports Zone'],
    },
    {
      name: "Sumaiya Rahman",
      email: "sumaiya@vendor.com",
      phone: "+8801711777777",
      storeName: "Sumaiya Home Decor",
      storeDescription: "Furniture and home decoration items",
      status: "APPROVED",
      plan: proPlan,
      categorySlug: "home-living",
      // categoryId: storeCategories['Sumaiya Home Decor'],
    },
  ];

  const vendorRecords = [];

  for (const vendor of vendors) {

    const existingVendor = await prisma.user.findFirst({
  where: {
    email: vendor.email,
    roleId: vendorRole.id,
  },
});
const vendorUser = existingVendor
  ? existingVendor
  : await prisma.user.create({
      data: {
        name: vendor.name,
        email: vendor.email,
        password: hashedPassword,
        roleId: vendorRole.id,
        customerStoreId: null,
        isActive: true,
      },
    });

    console.log(
      `Creating store for: ${vendor.storeName}, categorySlug: ${vendor.categorySlug}, categoryId: ${categoryRecords[vendor.categorySlug]?.id}`,
    );

    const statusMap: Record<string, StoreStatus> = {
      PENDING: StoreStatus.PENDING,
      APPROVED: StoreStatus.APPROVED,
      SUSPENDED: StoreStatus.SUSPENDED,
      DELETED: StoreStatus.DELETED,
    };

    const store = await prisma.store.create({
      data: {
        name: vendor.storeName,
        slug: vendor.storeName.toLowerCase().replace(/\s+/g, "-"),
        description: vendor.storeDescription,
        userId: vendorUser.id,
        categoryId: categoryRecords[vendor.categorySlug].id, // ✅ get actual ID
        status: statusMap[vendor.status] ?? StoreStatus.PENDING,
        isActive: vendor.status === "APPROVED",
      },
    });

    vendorRecords.push({ user: vendorUser, store, plan: vendor.plan });
  }

  console.log("✅ Vendors and stores created");

  // ==========================================
  // 5. CREATE SUBSCRIPTIONS & PAYMENTS
  // ==========================================
  console.log("💰 Creating subscriptions and payments...");

  const paymentMethods = ["BKASH", "SSLCOMMERZ", "COD"];

  for (const vendor of vendorRecords) {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 2); // Started 2 months ago

    const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    endDate.setDate(endDate.getDate() + vendor.plan.duration);

    // Create subscription
    const subscription = await prisma.subscription.create({
      data: {
        userId: vendor.user.id,
        subscriptionPlanId: vendor.plan.id,
        startDate,
        endDate,
        status:
          vendor.store.status === StoreStatus.APPROVED ? "ACTIVE" : "PENDING",
        // autoRenew: true,
      },
    });

    // Create payment for active subscriptions
    if (vendor.store.status === StoreStatus.APPROVED && vendor.plan.price > 0) {
      const paymentMethod =
        paymentMethods[Math.floor(Math.random() * paymentMethods.length)];

      await prisma.payment.create({
        data: {
          userId: vendor.user.id,
          subscriptionId: subscription.id,
          amount: vendor.plan.price,
          paymentMethod,
          paymentStatus: "PAID",
          transactionId: `TXN${Date.now()}${Math.random().toString(36).substr(2, 9)}`,
          paidAt: new Date(),
        },
      });
    }
  }

  console.log("✅ Subscriptions and payments created");

  // ==========================================
  // CREATE PRODUCT CATEGORIES (SEPARATE)
  // ==========================================
  console.log("📂 Creating product categories...");

  const productCategories = [
    { name: "Smartphones", slug: "smartphones" },
    { name: "Laptops", slug: "laptops" },
    { name: "Headphones", slug: "headphones" },
    { name: "Clothing", slug: "clothing" },
    { name: "Books", slug: "books-category" }, // Different slug to avoid conflict
    { name: "Furniture", slug: "furniture" },
  ];

  const productCategoryRecords: Record<string, any> = {};
  for (const cat of productCategories) {
    const category = await prisma.category.create({
      data: {
        name: cat.name,
        slug: cat.slug,
      },
    });
    productCategoryRecords[cat.slug] = category;
  }

  console.log("✅ Product categories created");

  // ==========================================
  // 7. CREATE PRODUCTS
  // ==========================================
  console.log("📦 Creating products...");

  const activeVendors = vendorRecords.filter(
    (v) => v.store.status === StoreStatus.APPROVED,
  );

  const products = [
    // Karim Electronics
    {
      storeId: activeVendors[0].store.id,
      categoryId: productCategoryRecords["smartphones"].id, // ✅ Use 'smartphones'
      name: "Samsung Galaxy S23",
      price: 89999,
      stock: 15,
    },
    {
      storeId: activeVendors[0].store.id,
      categoryId: productCategoryRecords["headphones"].id, // ✅ Use 'headphones'
      name: "Sony WH-1000XM5 Headphones",
      price: 29999,
      stock: 25,
    },
    {
      storeId: activeVendors[0].store.id,
      categoryId: productCategoryRecords["laptops"].id, // ✅ Use 'laptops'
      name: "MacBook Air M2",
      price: 129999,
      stock: 8,
    },

    // Fatema Fashion
    {
      storeId: activeVendors[1].store.id,
      categoryId: productCategoryRecords["clothing"].id, // ✅ Use 'clothing'
      name: "Cotton Saree",
      price: 2500,
      stock: 50,
    },
    {
      storeId: activeVendors[1].store.id,
      categoryId: productCategoryRecords["clothing"].id, // ✅ Use 'clothing'
      name: "Punjabi for Men",
      price: 1800,
      stock: 40,
    },

    // Rahim Books
    {
      storeId: activeVendors[2].store.id,
      categoryId: productCategoryRecords["books-category"].id, // ✅ Use 'books-category'
      name: "The Alchemist - Paulo Coelho",
      price: 350,
      stock: 100,
    },
    {
      storeId: activeVendors[2].store.id,
      categoryId: productCategoryRecords["books-category"].id, // ✅ Use 'books-category'
      name: "HSC Physics Guide",
      price: 450,
      stock: 80,
    },

    // Sumaiya Home Decor
    {
      storeId: activeVendors[3].store.id,
      categoryId: productCategoryRecords["furniture"].id, // ✅ Use 'furniture'
      name: "Wooden Coffee Table",
      price: 8500,
      stock: 12,
    },
    {
      storeId: activeVendors[3].store.id,
      categoryId: productCategoryRecords["furniture"].id, // ✅ Use 'furniture'
      name: "Wall Clock",
      price: 1200,
      stock: 30,
    },
  ];

  for (const product of products) {
    await prisma.product.create({
      data: {
        name: product.name,
        slug: product.name.toLowerCase().replace(/\s+/g, "-"),
        description: `High quality ${product.name}`,
        storeId: product.storeId,
        categoryId: product.categoryId,
        // productData: {},
        variants: {
          create: {
            sku: `SKU-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            price: product.price,
            stock: product.stock,
            isDefault: true,
          },
        },
      },
    });
  }

  console.log("✅ Products created");

  // ==========================================
  // 8. CREATE CUSTOMER USERS
  // ==========================================
  console.log("👥 Creating customers...");

  const customers = [
    {
      name: "Abdul Mannan",
      email: "mannan@customer.com",
      phone: "+8801811111111",
    },
    {
      name: "Ayesha Siddiqua",
      email: "ayesha@customer.com",
      phone: "+8801811111112",
    },
    {
      name: "Rafiq Islam",
      email: "rafiq@customer.com",
      phone: "+8801811111113",
    },
    {
      name: "Nadia Ahmed",
      email: "nadia@customer.com",
      phone: "+8801811111114",
    },
    {
      name: "Hasan Mahmud",
      email: "hasan@customer.com",
      phone: "+8801811111115",
    },
  ];

  const customerRecords = [];
  for (const customer of customers) {
    const user = await prisma.user.create({
      data: {
        name: customer.name,
        email: customer.email,
        password: hashedPassword,
        // phone: customer.phone,
        roleId: customerRole.id,
        isActive: true,
      },
    });
    customerRecords.push(user);
  }

  console.log("✅ Customers created");

  // ==========================================
  // 9. CREATE ORDERS
  // ==========================================
  console.log("🛒 Creating orders...");

  const allProducts = await prisma.product.findMany({
    include: { variants: true },
  });

  // Generate orders over the last 60 days
  const ordersToCreate = 150;

  for (let i = 0; i < ordersToCreate; i++) {
    const customer =
      customerRecords[Math.floor(Math.random() * customerRecords.length)];
    const product = allProducts[Math.floor(Math.random() * allProducts.length)];
    const variant = product.variants[0];

    // Random date in last 60 days
    const orderDate = new Date();
    orderDate.setDate(orderDate.getDate() - Math.floor(Math.random() * 60));

    const quantity = Math.floor(Math.random() * 3) + 1;
    const price = variant.price;
    const totalAmount = price * quantity;

    const orderStatuses = [
      OrderStatus.PLACED,
      OrderStatus.CONFIRMED,
      OrderStatus.SHIPPED,
      OrderStatus.DELIVERED,
      OrderStatus.CANCELLED,
    ];

    const paymentStatuses = [
      PaymentStatus.PAID,
      PaymentStatus.PENDING,
      PaymentStatus.FAILED,
    ];

    const paymentMethodsArray: paymentMethod[] = [
      paymentMethod.COD,
      paymentMethod.SSLCOMMERZ,
      paymentMethod.BKASH,
    ];

    const orderStatus =
      orderStatuses[Math.floor(Math.random() * orderStatuses.length)];
    const paymentStatus =
      orderStatus === OrderStatus.DELIVERED
        ? PaymentStatus.PAID
        : paymentStatuses[Math.floor(Math.random() * 2)];

    await prisma.order.create({
      data: {
        storeId: product.storeId,
        userId: customer.id,
        totalAmount,
        status: orderStatus,
        paymentStatus,
        paymentMethod:
          paymentMethodsArray[
            Math.floor(Math.random() * paymentMethodsArray.length)
          ],
        createdAt: orderDate,
        items: {
          create: {
            productId: product.id,
            productVariantId: variant.id,
            quantity,
            price,
          },
        },
      },
    });
  }

  console.log("✅ Orders created");

  // ==========================================
// 11. STORE-WISE ANALYTICS SEED DATA
// ==========================================
console.log("📊 Creating store-wise analytics data...");

// Config: 6 months of data per store with growth trends
const MONTHS_BACK = 6;

// Per-store monthly growth multipliers (simulates different growth trajectories)
const storeGrowthProfiles: Record<string, { baseOrders: number; growthRate: number; cancelRate: number }> = {
  "karim-electronics":     { baseOrders: 20, growthRate: 1.15, cancelRate: 0.08 },  // Strong growth
  "fatema-fashion-house":  { baseOrders: 15, growthRate: 1.10, cancelRate: 0.12 },  // Moderate growth
  "rahim-books-&-stationery": { baseOrders: 10, growthRate: 1.05, cancelRate: 0.06 }, // Slow steady
  "sumaiya-home-decor":    { baseOrders: 12, growthRate: 1.20, cancelRate: 0.10 },  // Fast growth
};

// Delete old random orders first to avoid duplicates
await prisma.orderItem.deleteMany({});
await prisma.order.deleteMany({});
console.log("🗑️  Cleared old orders");

const allProductsForAnalytics = await prisma.product.findMany({
  include: { variants: true },
});

// Group products by store
const productsByStore: Record<string, typeof allProductsForAnalytics> = {};
for (const product of allProductsForAnalytics) {
  if (!productsByStore[product.storeId]) {
    productsByStore[product.storeId] = [];
  }
  productsByStore[product.storeId].push(product);
}

const activeStores = await prisma.store.findMany({
  where: { status: StoreStatus.APPROVED },
});

for (const store of activeStores) {
  const profile = storeGrowthProfiles[store.slug] ?? {
    baseOrders: 10,
    growthRate: 1.08,
    cancelRate: 0.10,
  };

  const storeProducts = productsByStore[store.id] ?? [];
  if (storeProducts.length === 0) continue;

  for (let monthOffset = MONTHS_BACK - 1; monthOffset >= 0; monthOffset--) {
    // Orders grow each month by growthRate
    const monthlyOrderCount = Math.round(
      profile.baseOrders * Math.pow(profile.growthRate, MONTHS_BACK - 1 - monthOffset)
    );

    for (let o = 0; o < monthlyOrderCount; o++) {
      const customer = customerRecords[Math.floor(Math.random() * customerRecords.length)];
      const product = storeProducts[Math.floor(Math.random() * storeProducts.length)];
      const variant = product.variants[0];

      // Random day within that month
      const orderDate = new Date();
      orderDate.setMonth(orderDate.getMonth() - monthOffset);
      orderDate.setDate(Math.floor(Math.random() * 28) + 1);
      orderDate.setHours(Math.floor(Math.random() * 24));

      const quantity = Math.floor(Math.random() * 3) + 1;
      const totalAmount = variant.price * quantity;

      // Apply cancel rate for this store's profile
      const isCancelled = Math.random() < profile.cancelRate;

      // Older months more likely delivered, recent months more likely processing
      const isOldMonth = monthOffset >= 2;
      let orderStatus: OrderStatus;
      let paymentStatus: PaymentStatus;

      if (isCancelled) {
        orderStatus = OrderStatus.CANCELLED;
        paymentStatus = PaymentStatus.FAILED;
      } else if (isOldMonth) {
        // Older orders mostly delivered
        orderStatus = Math.random() < 0.85
          ? OrderStatus.DELIVERED
          : OrderStatus.SHIPPED;
        paymentStatus = PaymentStatus.PAID;
      } else {
        // Recent orders in various states
        const recentStatuses = [
          OrderStatus.PLACED,
          OrderStatus.CONFIRMED,
          OrderStatus.SHIPPED,
          OrderStatus.DELIVERED,
        ];
        orderStatus = recentStatuses[Math.floor(Math.random() * recentStatuses.length)];
        paymentStatus = orderStatus === OrderStatus.DELIVERED
          ? PaymentStatus.PAID
          : Math.random() < 0.6
          ? PaymentStatus.PAID
          : PaymentStatus.PENDING;
      }

      const paymentMethodsArray: paymentMethod[] = [
        paymentMethod.COD,
        paymentMethod.SSLCOMMERZ,
        paymentMethod.BKASH,
      ];

      await prisma.order.create({
        data: {
          storeId: store.id,
          userId: customer.id,
          totalAmount,
          status: orderStatus,
          paymentStatus,
          paymentMethod:
            paymentMethodsArray[Math.floor(Math.random() * paymentMethodsArray.length)],
          createdAt: orderDate,
          items: {
            create: {
              productId: product.id,
              productVariantId: variant.id,
              quantity,
              price: variant.price,
            },
          },
        },
      });
    }

    console.log(
      `  ✅ Store: ${store.name} | Month -${monthOffset}: ${monthlyOrderCount} orders`
    );
  }
}

console.log("✅ Store-wise analytics data created");

// ==========================================
// ANALYTICS VERIFICATION QUERY
// ==========================================
console.log("\n📈 STORE ANALYTICS SUMMARY:");
console.log("─".repeat(60));

for (const store of activeStores) {
  const [totalRevenue, totalOrders, cancelledOrders, productCount] = await Promise.all([
    prisma.order.aggregate({
      where: { storeId: store.id, paymentStatus: "PAID" },
      _sum: { totalAmount: true },
    }),
    prisma.order.count({ where: { storeId: store.id } }),
    prisma.order.count({ where: { storeId: store.id, status: OrderStatus.CANCELLED } }),
    prisma.product.count({ where: { storeId: store.id } }),
  ]);

  console.log(`\n🏪 ${store.name}`);
  console.log(`   Products     : ${productCount}`);
  console.log(`   Total Orders : ${totalOrders}`);
  console.log(`   Cancelled    : ${cancelledOrders}`);
  console.log(`   Revenue (BDT): ৳${totalRevenue._sum.totalAmount?.toLocaleString() ?? 0}`);
}

  // ==========================================
  // 10. SUMMARY
  // ==========================================
  console.log("\n" + "=".repeat(50));
  console.log("🎉 SEED DATA CREATED SUCCESSFULLY!");
  console.log("=".repeat(50));

  const summary = {
    roles: await prisma.role.count(),
    subscriptionPlans: await prisma.subscriptionPlan.count(),
    users: await prisma.user.count(),
    stores: await prisma.store.count(),
    activeStores: await prisma.store.count({
      where: { status: StoreStatus.APPROVED },
    }),
    pendingStores: await prisma.store.count({
      where: { status: StoreStatus.PENDING },
    }),
    subscriptions: await prisma.subscription.count(),
    payments: await prisma.payment.count(),
    categories: await prisma.category.count(),
    products: await prisma.product.count(),
    orders: await prisma.order.count(),
  };

  console.log("\n📊 STATISTICS:");
  console.table(summary);

  console.log("\n🔐 LOGIN CREDENTIALS:");
  console.log("─".repeat(50));
  console.log("ADMIN:");
  console.log("  Email: admin@ecommerce.com");
  console.log("  Password: ChangeMe12345!");
  console.log("\nVENDORS (all use same password):");
  console.log("  karim@vendor.com / ChangeMe12345!");
  console.log("  fatema@vendor.com / ChangeMe12345!");
  console.log("  rahim@vendor.com / ChangeMe12345!");
  console.log("  sumaiya@vendor.com / ChangeMe12345!");
  console.log("\nCUSTOMERS (all use same password):");
  console.log("  mannan@customer.com / ChangeMe12345!");
  console.log("  ayesha@customer.com / ChangeMe12345!");
  console.log("─".repeat(50));

  console.log("\n✅ Seed completed! Run: npx tsx prisma/admin-seed.ts");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
