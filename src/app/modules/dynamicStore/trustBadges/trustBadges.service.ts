import { prisma } from "../../../lib/prisma";


const createTrustBadge = async (storeId: string, payload: any) => {
  const result = await prisma.trustBadge.create({
    data: {
      storeId,
      title: payload.title,
      subtitle: payload.subtitle,
      iconUrl: payload.iconUrl,
      order: payload.order || 0,
    },
  });

  return result;
};

const getTrustBadgesByStore = async (storeId: string) => {
  const result = await prisma.trustBadge.findMany({
    where: { storeId },
    orderBy: { order: "asc" },
  });

  return result;
};

const updateTrustBadge = async (id: string, payload: any) => {
  const result = await prisma.trustBadge.update({
    where: { id },
    data: payload,
  });

  return result;
};

const deleteTrustBadge = async (id: string) => {
  const result = await prisma.trustBadge.delete({
    where: { id },
  });

  return result;
};

export const TrustBadgeService = {
  createTrustBadge,
  getTrustBadgesByStore,
  updateTrustBadge,
  deleteTrustBadge,
};