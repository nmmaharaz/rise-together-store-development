import { prisma } from "../../../lib/prisma";



const createNavigation = async (storeId : string, payload : any) => {
  return await prisma.navigation.create({
    data: {
      storeId,
      logoUrl: payload.logoUrl,
      showCart: payload.showCart ?? true,
      showProfile: payload.showProfile ?? true,
      showSearch: payload.showSearch ?? true,

      menus: {
        create: payload.menus.map((menu : any) => ({
          title: menu.title,
          order: menu.order ?? 0,
          isMega: menu.isMega ?? false,

          items: {
            create: menu.items.map((item : any) => ({
              label: item.label,
              url: item.url,
              type: item.type,
              order: item.order ?? 0,
            })),
          },
        })),
      },
    },
    include: {
      menus: {
        orderBy: { order: "asc" },
        include: {
          items: { orderBy: { order: "asc" } },
        },
      },
    },
  });
};

const getNavigationByStore = async (storeId: string) => {
  return await prisma.navigation.findUnique({
    where: { storeId },
    include: {
      menus: {
        orderBy: { order: "asc" },
        include: { items: { orderBy: { order: "asc" } } },
      },
    },
  });
};

const updateNavigation = async (storeId: string, payload: any) => {
  return await prisma.$transaction(async (tx) => {
    // Include menus and items
    const nav = await tx.navigation.findUnique({
      where: { storeId },
      include: { menus: { include: { items: true } } }, // <--- important
    });

    if (!nav) throw new Error("Navigation not found");

    const menuIds = nav.menus.map((m) => m.id);

    // Delete old menu items
    if (menuIds.length > 0) {
      await tx.menuItem.deleteMany({
        where: { menuId: { in: menuIds } },
      });

      await tx.menu.deleteMany({
        where: { id: { in: menuIds } },
      });
    }

    // Update navigation with new menus/items
    const updatedNav = await tx.navigation.update({
      where: { id: nav.id },
      data: {
        logoUrl: payload.logoUrl,
        menus: {
          create: payload.menus.map((menu: any) => ({
            title: menu.title,
            order: menu.order,
            items: {
              create: menu.items || [],
            },
          })),
        },
      },
      include: {
        menus: { include: { items: true } },
      },
    });

    return updatedNav;
  });
};

const deleteNavigation = async (storeId: string) => {
  return await prisma.$transaction(async (tx) => {
    const nav = await tx.navigation.findUnique({
      where: { storeId },
      include: { menus: true }, // include menus to safely map ids
    });

    if (!nav) throw new Error("Navigation not found");

    const menuIds = nav.menus.map((m) => m.id);

    if (menuIds.length > 0) {
      await tx.menuItem.deleteMany({
        where: { menuId: { in: menuIds } },
      });

      await tx.menu.deleteMany({
        where: { id: { in: menuIds } },
      });
    }

    await tx.navigation.delete({ where: { id: nav.id } });

    return true;
  });
};

export const navigationService = {
  createNavigation,
  getNavigationByStore,
  updateNavigation,
  deleteNavigation,
};