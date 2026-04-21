import { prisma } from "../../../lib/prisma";
import { CreateBrandInput, UpdateBrandInput } from "./brandShowcase.validation";

const createBrand = async (storeId: string, payload: CreateBrandInput) => {
  const result = await prisma.brandShowcase.create({
    data: {
      storeId,
      name: payload.name,
      logoUrl: payload.logoUrl,
      website: payload.website,
      order: payload.order || 0,
    },
  });

  return result;
};

const getBrandsByStore = async (storeId: string) => {
  const result = await prisma.brandShowcase.findMany({
    where: { storeId },
    orderBy: { order: "asc" },
  });

  return result;
};

const updateBrand = async (id: string, payload: UpdateBrandInput) => {
  const result = await prisma.brandShowcase.update({
    where: { id },
    data: payload,
  });

  return result;
};

const deleteBrand = async (id: string) => {
  const result = await prisma.brandShowcase.delete({
    where: { id },
  });

  return result;
};

export const BrandService = {
  createBrand,
  getBrandsByStore,
  updateBrand,
  deleteBrand,
};
