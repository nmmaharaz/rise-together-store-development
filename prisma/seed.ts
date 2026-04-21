import { prisma } from "../src/app/lib/prisma";
import { RolePermissionType } from "@prisma/client";

async function seedRoles() {
  const roles = [
    { name: "SUPER_ADMIN", type: RolePermissionType.ADMIN },
    { name: "ADMIN", type: RolePermissionType.ADMIN },
    { name: "VENDOR", type: RolePermissionType.VENDOR },
    { name: "FREE-VENDOR", type: RolePermissionType.VENDOR },
    { name: "CUSTOMER", type: RolePermissionType.VENDOR },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {
        type: role.type,
      },
      create: {
        name: role.name,
        type: role.type,
      },
    });
  }

  console.log("✅ Roles seeded");
}

async function seedPermissions() {
  const permissions = [
    { name: "category", type: RolePermissionType.ADMIN },
    { name: "Coupon", type: RolePermissionType.VENDOR },
    { name: "Product", type: RolePermissionType.VENDOR },
    { name: "order", type: RolePermissionType.VENDOR },
    { name: "ROLES", type: RolePermissionType.VENDOR },
    { name: "PERMISSIONS", type: RolePermissionType.VENDOR },
    { name: "USERS", type: RolePermissionType.ADMIN },
    { name: "STORE_CREDENTIALS", type: RolePermissionType.VENDOR },
    { name: "STORE", type: RolePermissionType.VENDOR },
    { name: "STORE_PAYMENT_METHOD", type: RolePermissionType.VENDOR },
    { name: "ORDERS", type: RolePermissionType.VENDOR },
    { name: "DASHBOARD_ACCESS", type: RolePermissionType.ADMIN },
    { name: "VENDOR_DASHBOARD_ACCESS", type: RolePermissionType.VENDOR },
    { name: "SOCIAL-ACCOUNTS", type: RolePermissionType.VENDOR },
    { name: "FAQ", type: RolePermissionType.VENDOR },
    { name: "POLICY", type: RolePermissionType.VENDOR },
    { name: "CATEGORY", type: RolePermissionType.VENDOR },
  ];

  for (const permission of permissions) {
    await prisma.permission.upsert({
      where: { name: permission.name },
      update: {
        type: permission.type,
      },
      create: {
        name: permission.name,
        type: permission.type,
      },
    });
  }

  console.log("✅ Permissions seeded");
}

async function seedRolePermissions() {
  const rolePermissions = [
    // {
    //   role: "SUPER_ADMIN",
    //   permissions: [
    //     { name: "category", allowed: true },
    //     { name: "product", allowed: true },
    //     { name: "order", allowed: true },
    //     { name: "users", allowed: true },
    //   ],
    // },
    {
      role: "ADMIN",
      permissions: [
        { name: "category", allowed: true },
        { name: "users", allowed: true },
      ],
    },
    {
      role: "VENDOR",
      permissions: [
        { name: "Product", allowed: true },
        { name: "Coupon", allowed: true },
        { name: "order", allowed: true },
        { name: "PERMISSIONS", allowed: true },
        { name: "ROLES", allowed: true },
        { name: "USERS", allowed: true },
        { name: "STORE_CREDENTIALS", allowed: true },
        { name: "STORE", allowed: true },
        { name: "STORE_PAYMENT_METHOD", allowed: true },
        { name: "VENDOR_DASHBOARD_ACCESS", allowed: true },
        { name: "SOCIAL-ACCOUNTS", allowed: true },
        { name: "FAQ", allowed: true },
        { name: "POLICY", allowed: true },
        { name: "CATEGORY", allowed: true },
      ],
    },
    {
      role: "FREE-VENDOR",
      permissions: [
        { name: "Product", allowed: true },
        { name: "Coupon", allowed: true },
        { name: "order", allowed: true },
        { name: "PERMISSIONS", allowed: true },
        { name: "ROLES", allowed: true },
        { name: "USERS", allowed: true },
        { name: "STORE_CREDENTIALS", allowed: true },
        { name: "STORE", allowed: true },
        { name: "STORE_PAYMENT_METHOD", allowed: true },
        { name: "VENDOR_DASHBOARD_ACCESS", allowed: true },
        { name: "SOCIAL-ACCOUNTS", allowed: true },
        { name: "FAQ", allowed: true },
        { name: "POLICY", allowed: true },
        { name: "CATEGORY", allowed: true },
      ],
    },
  ];

  for (const item of rolePermissions) {
    const role = await prisma.role.findUnique({
      where: { name: item.role },
    });

    if (!role) {
      console.log(`⚠️ Role not found: ${item.role}`);
      continue;
    }

    for (const permissionData of item.permissions) {
      const permission = await prisma.permission.findUnique({
        where: { name: permissionData.name },
      });

      if (!permission) {
        console.log(`⚠️ Permission not found: ${permissionData.name}`);
        continue;
      }

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {
          allowed: permissionData.allowed,
        },
        create: {
          roleId: role.id,
          permissionId: permission.id,
          allowed: permissionData.allowed,
        },
      });
    }
  }

  console.log("✅ Role permissions seeded");
}

async function seedCouriers() {
  const couriers = [
    {
      name: "Pathao",
      code: "PATHAO",
      apiBaseUrl: "https://hermes-api.pathao.com/api/v1",
      isActive: true,
    },
    {
      name: "RedX",
      code: "REDX",
      apiBaseUrl: "https://sandbox.redx.com.bd/v1.0.0-beta",
      isActive: true,
    },
    {
      name: "Steadfast",
      code: "STEADFAST",
      apiBaseUrl: "https://portal.packzy.com/api/v1",
      isActive: true,
    },
    {
      name: "eCourier",
      code: "ECOURIER",
      apiBaseUrl: "https://backoffice.ecourier.com.bd/api",
      isActive: true,
    },
    {
      name: "PaperFly",
      code: "PAPERFLY",
      apiBaseUrl: "https://api.paperfly.com.bd",
      isActive: true,
    },
  ];

  for (const courier of couriers) {
    await prisma.courier.upsert({
      where: { code: courier.code },
      update: courier,
      create: courier,
    });
  }

  console.log("✅ Couriers seeded");
}

async function seedWebCategories() {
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
}

async function main() {
  await seedRoles();
  await seedPermissions();
  await seedRolePermissions();
  await seedWebCategories();
  // await seedCouriers();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
