import { prisma } from "../../../lib/prisma";

const GLOBAL_ID = "GLOBAL";

const getFullConfiguration = async () => {
  const settings =
    (await prisma.deliverySettings.findUnique({ where: { id: GLOBAL_ID } })) ??
    (await prisma.deliverySettings.create({ data: { id: GLOBAL_ID } }));

  const weightRules = await prisma.weightRule.findMany({ orderBy: { minWeight: "asc" } });
  const zones = await prisma.deliveryZone.findMany({ orderBy: { createdAt: "desc" } });
  const couriers = await prisma.courier.findMany({ orderBy: { createdAt: "desc" } }); 

  return { settings, weightRules, zones, couriers };
};

const updateFullConfiguration = async (payload: any) => {
  const { settings, weightRules, zones } = payload || {};

  return prisma.$transaction(async (tx) => {
    let updatedSettings = null;

    if (settings) {
      updatedSettings = await tx.deliverySettings.upsert({
        where: { id: GLOBAL_ID },
        create: { id: GLOBAL_ID, ...settings },
        update: settings,
      });
    } else {
      updatedSettings =
        (await tx.deliverySettings.findUnique({ where: { id: GLOBAL_ID } })) ??
        (await tx.deliverySettings.create({ data: { id: GLOBAL_ID } }));
    }

    // Upsert many weight rules (create/update)
    if (Array.isArray(weightRules)) {
      for (const r of weightRules) {
        if (r.id) {
          await tx.weightRule.update({
            where: { id: r.id },
            data: {
              minWeight: r.minWeight,
              maxWeight: r.maxWeight ?? null,
              price: r.price,
              isActive: r.isActive ?? true,
            },
          });
        } else {
          await tx.weightRule.create({
            data: {
              minWeight: r.minWeight,
              maxWeight: r.maxWeight ?? null,
              price: r.price,
              isActive: r.isActive ?? true,
            },
          });
        }
      }
    }

    // Upsert many zones (create/update)
    if (Array.isArray(zones)) {
      for (const z of zones) {
        if (z.id) {
          await tx.deliveryZone.update({
            where: { id: z.id },
            data: {
              zoneName: z.zoneName,
              cities: z.cities,
              deliveryCharge: z.deliveryCharge,
              status: z.status ?? "ACTIVE",
              estimatedDaysMin: z.estimatedDaysMin ?? null,
              estimatedDaysMax: z.estimatedDaysMax ?? null,
            },
          });
        } else {
          await tx.deliveryZone.create({
            data: {
              zoneName: z.zoneName,
              cities: z.cities,
              deliveryCharge: z.deliveryCharge,
              status: z.status ?? "ACTIVE",
              estimatedDaysMin: z.estimatedDaysMin ?? null,
              estimatedDaysMax: z.estimatedDaysMax ?? null,
            },
          });
        }
      }
    }

    const final = await getFullConfiguration();
    return final;
  });
};

export const DeliveryConfigurationService = {
  getFullConfiguration,
  updateFullConfiguration,
};