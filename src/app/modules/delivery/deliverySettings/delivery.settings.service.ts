import { prisma } from "../../../lib/prisma";

const GLOBAL_ID = "GLOBAL";

const getSettings = async () => {
  const settings = await prisma.deliverySettings.findUnique({ where: { id: GLOBAL_ID } });

  // ensure singleton exists
  if (!settings) {
    return prisma.deliverySettings.create({
      data: { id: GLOBAL_ID },
    });
  }

  return settings;
};

const updateSettings = async (payload: any) => {
  return prisma.deliverySettings.upsert({
    where: { id: GLOBAL_ID },
    create: { id: GLOBAL_ID, ...payload },
    update: payload,
  });
};

export const DeliverySettingsService = {
  getSettings,
  updateSettings,
};