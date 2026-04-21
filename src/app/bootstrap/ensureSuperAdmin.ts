import bcrypt from "bcrypt";
import config from "../config";
import { prisma } from "../lib/prisma";

export async function ensureSuperAdmin() {
  if (config.auto_seed_super_admin !== "true") return;

  const email = config.super_admin_email?.toLowerCase();
  const password = config.super_admin_password;
  const roleName = config.super_admin_role || "SUPER_ADMIN";
  const roleType = "ADMIN";

  if (!email || !password) {
    console.log("❌ SUPER_ADMIN env variables missing");
    return;
  }

  //Ensure SUPER_ADMIN role exists
  const role = await prisma.role.upsert({
    where: { name: roleName },
    update: {},
    create: { name: roleName, type: roleType },
  });

  //Ensure SUPER_ADMIN user exists
  let user = await prisma.user.findFirst({
    where: { email, customerStoreId: null },
  });

  if (!user) {
    const hashedPassword = await bcrypt.hash(password, 10);

    user = await prisma.user.create({
      data: {
        name: "Super Admin",
        email,
        password: hashedPassword,
        roleId: role.id,
        emailVerified: true,
      },
    });

    console.log("✅ Super Admin user created:", email);
  } else {
    console.log("ℹ️ Super Admin already exists:", email);
  }

  //Assign ALL permissions to user
  const permissions = await prisma.permission.findMany();

  if (permissions.length === 0) {
    console.log("⚠️ No permissions found, skipping permission assignment");
    return;
  }

  // await prisma.$transaction(async (tx) => {
  //   // Remove existing permissions
  //   await tx.userPermission.deleteMany({
  //     where: { userId: user!.id },
  //   });

  //   // Assign all permissions
  //   await tx.userPermission.createMany({
  //     data: permissions.map((p) => ({
  //       userId: user!.id,
  //       permissionId: p.id,
  //       allowed: true,
  //     })),
  //     skipDuplicates: true,
  //   });
  // });

  // console.log("✅ All permissions assigned to SUPER_ADMIN");
}
