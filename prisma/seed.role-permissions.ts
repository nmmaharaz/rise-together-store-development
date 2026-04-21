// // Optional: seed role-permissions (allow all for SUPER_ADMIN)
// async function seedRolePermissions() {
//   const superAdminRole = await prisma.role.findUnique({ where: { name: "SUPER_ADMIN" } });
//   const permissions = await prisma.permission.findMany();

//   if (!superAdminRole) throw new Error("SUPER_ADMIN role not found");

//   for (const permission of permissions) {
//     await prisma.userPermission.upsert({
//       where: {
//         userId_permissionId: {
//           userId: superAdminRole.id, // NOTE: usually we link to a user, not role
//           permissionId: permission.id,
//         },
//       },
//       update: {},
//       create: {
//         userId: superAdminRole.id, // ⚠ This might be wrong; UserPermission links users, not roles
//         permissionId: permission.id,
//         allowed: true,
//       },
//     });
//   }

//   console.log("✅ Role permissions seeded");
// }

// import { prisma } from "../src/app/lib/prisma";

// async function seedRolePermissions() {
//   const rolePermissions = [
//     // {
//     //   role: "SUPER_ADMIN",
//     //   permissions: [
//     //     { name: "category", allowed: true },
//     //     { name: "product", allowed: true },
//     //     { name: "order", allowed: true },
//     //     { name: "users", allowed: true },
//     //   ],
//     // },
//     {
//       role: "ADMIN",
//       permissions: [
//         { name: "category", allowed: true },
//         { name: "users", allowed: true },
//       ],
//     },
//     {
//       role: "VENDOR",
//       permissions: [
//         { name: "product", allowed: true },
//         { name: "order", allowed: true },
//       ],
//     },
//   ];

//   for (const item of rolePermissions) {
//     const role = await prisma.role.findUnique({
//       where: { name: item.role },
//     });

//     if (!role) {
//       console.log(`⚠️ Role not found: ${item.role}`);
//       continue;
//     }

//     for (const permissionData of item.permissions) {
//       const permission = await prisma.permission.findUnique({
//         where: { name: permissionData.name },
//       });

//       if (!permission) {
//         console.log(`⚠️ Permission not found: ${permissionData.name}`);
//         continue;
//       }

//       await prisma.rolePermission.upsert({
//         where: {
//           roleId_permissionId: {
//             roleId: role.id,
//             permissionId: permission.id,
//           },
//         },
//         update: {
//           allowed: permissionData.allowed,
//         },
//         create: {
//           roleId: role.id,
//           permissionId: permission.id,
//           allowed: permissionData.allowed,
//         },
//       });
//     }
//   }

//   console.log("✅ Role permissions seeded");
// }
