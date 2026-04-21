import { prisma } from "../../lib/prisma";




// ➕ CREATE
const createFeature = async (payload: {
  subscriptionPlanId: string;
  feature: string;
}) => {
  return prisma.subscriptionFeature.create({
    data: {
      subscriptionPlanId: payload.subscriptionPlanId,
      feature: payload.feature,
    },
  });
};

//  UPDATE
const updateFeature = async (
  id: string,
  payload: { feature?: string }
) => {
  return prisma.subscriptionFeature.update({
    where: { id },
    data: payload,
  });
};

// DELETE
const deleteFeature = async (id: string) => {
  return prisma.subscriptionFeature.delete({
    where: { id },
  });
};
export const featureService = {
    createFeature,updateFeature,deleteFeature,
}
