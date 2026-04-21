import { CacheService } from "../../../utils/cacheService";
import { prisma } from "../../lib/prisma";
import { IAddFlashSaleProduct, ICreateFlashSale } from "./flashSale.type";

// new sell create 
const createFlashSale = async (payload: ICreateFlashSale) => {
  const result = await prisma.flashSale.create({
    data: {
      ...payload,
      startDate: new Date(payload.startDate),
      endDate: new Date(payload.endDate),
    },
  });
  await CacheService.delete("flash-sale:active");
  return result;
};

// add product to flash sale with validation and duplicate check
const addProductToFlashSale = async (payload: IAddFlashSaleProduct) => {
  // validation: ensure sale price is less than old price 
  if (payload.salePrice >= payload.oldPrice) {
    throw new Error("Sale price must be less than the original price!");
  }

  // duplicate check: ensure the same product (and variant) isn't already in the same flash sale
  const existing = await prisma.flashSaleProduct.findFirst({
    where: {
      flashSaleId: payload.flashSaleId,
      productId: payload.productId,
      variantId: payload.variantId ?? null,
    },
  });

  if (existing) {
    throw new Error("This product is already in the flash sale");
  }

  const result = await prisma.flashSaleProduct.create({
    data:{ ...payload,
      soldCount: 0,
    },
  });

  await CacheService.delete("flash-sale:active");
  return result;
};


const getAllFlashSales = async (query: any) => {
  const { page = 1, limit = 10 } = query;
  const skip = (Number(page) - 1) * Number(limit);

  const result = await prisma.flashSale.findMany({
    include: {
      _count: {
        select: { products: true } 
      }
    },
    orderBy: { createdAt: "desc" }, 
    skip,
    take: Number(limit),
  });

  const total = await prisma.flashSale.count();

  return {
    meta: { page: Number(page), limit: Number(limit), total },
    data: result,
  };
};

// activated expired sales automatically 
const deactivateExpiredSales = async () => {
  const now = new Date();
  await prisma.flashSale.updateMany({
    where: {
      endDate: { lt: now },
      isActive: true,
    },
    data: { isActive: false },
  });
};

// Active flash sale get with countdowm time 
const getActiveFlashSale = async () => {
  const cacheKey = "flash-sale:active";
  
  await deactivateExpiredSales();

  const cached = await CacheService.get(cacheKey);
  if (cached) return cached;

  const now = new Date();
  const sale = await prisma.flashSale.findFirst({
    where: {
      isActive: true,
      startDate: { lte: now },
      endDate: { gte: now },
    },
    include: { // simplified include for all related data
      products: {
        include: {
          product: {
            select: {
              name: true,
              slug: true,
              productMedia: { take: 1 }
            }
          },
          variant: {
            select: {
              id: true,
              sku: true,
              price: true,
              
            }
          }
        }
      }
    }
  });

  if (!sale) return null;

  const formatted = {
    ...sale,
    remainingTime: Math.max(sale.endDate.getTime() - Date.now(), 0),
  };

  await CacheService.set(cacheKey, formatted, { ttl: 30 });
  return formatted;
};

// delete product from flash sale 
const removeProduct = async (id: string) => {
  const result = await prisma.flashSaleProduct.delete({ where: { id } });
  await CacheService.delete("flash-sale:active");
  return result;
};

// ১. update flash sale 
const updateFlashSale = async (id: string, payload: Partial<ICreateFlashSale>) => {
  const isExist = await prisma.flashSale.findUnique({ where: { id } });
  if (!isExist) {
    throw new Error("Flash Sale not found!");
  }

  const result = await prisma.flashSale.update({
    where: { id },
    data: {
      ...payload,
      startDate: payload.startDate ? new Date(payload.startDate) : undefined,
      endDate: payload.endDate ? new Date(payload.endDate) : undefined,
    },
  });

  await CacheService.delete("flash-sale:active");
  return result;
};

// ২. status togole  (Active/Inactive)
const toggleStatus = async (id: string) => {
  const isExist = await prisma.flashSale.findUnique({ where: { id } });
  if (!isExist) {
    throw new Error("Flash Sale not found!");
  }

  const result = await prisma.flashSale.update({
    where: { id },
    data: {
      isActive: !isExist.isActive, 
    },
  });

  await CacheService.delete("flash-sale:active");
  return result;
};
const deleteFlashSale = async (id: string) => {
  
  const isExist = await prisma.flashSale.findUnique({
    where: { id },
  });

  if (!isExist) {
    throw new Error("Flash Sale not found!");
  }

  
  const result = await prisma.flashSale.delete({
    where: { id },
  });

  
  await CacheService.delete("flash-sale:active");

  return result;
};

export const FlashSaleService = {
  createFlashSale,
  addProductToFlashSale,
  getAllFlashSales,
  getActiveFlashSale,
  removeProduct,
  deactivateExpiredSales ,
  toggleStatus,
  updateFlashSale,
  deleteFlashSale
};