import { prisma } from "../app/lib/prisma";

export const getUserPermissions = async (userId: string): Promise<string[]> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: {
        select: {
          rolePermissions: {
            select: {
              allowed: true,
              permission: {
                select: { name: true },
              },
            },
          },
        },
      },
      userPermissions: {
        select: {
          allowed: true,
          permission: {
            select: { name: true },
          },
        },
      },
    },
  });

  if (!user) return [];

  // 1️⃣ Role permissions
  const rolePermissions = user.role.rolePermissions
    .filter((rp) => rp.allowed)
    .map((rp) => rp.permission.name);

  // 2️⃣ User-specific overrides
  const userPermissionMap = new Map(
    user.userPermissions.map((up) => [up.permission.name, up.allowed]),
  );

  // 3️⃣ Merge (user overrides role)
  const finalPermissions = new Set(rolePermissions);

  for (const [permName, allowed] of userPermissionMap) {
    if (allowed) {
      finalPermissions.add(permName);
    } else {
      finalPermissions.delete(permName);
    }
  }

  return Array.from(finalPermissions);
};
