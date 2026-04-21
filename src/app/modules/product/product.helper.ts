import { uploadToCloudinary } from "../../../utils/cloudinary";
import { prisma } from "../../lib/prisma";

import { Prisma } from "@prisma/client";
import { ProductFilterDTO } from "./product.type";

export type FileType = Express.Multer.File;

export type CloudinaryUploadResult = {
  url: string;
  publicId: string;
  isMain: boolean;
  type: string;
};

type ProductMediaInput = {
  id?: string;
  url: string;
  publicId?: string;
  type: string;
  isMain?: boolean;
};

type ProcessedVariant = {
  sku: string;
  price: number;
  basePrice?: number;
  stock?: number;
  weight?: number;
  isDefault?: boolean;
  media?: CloudinaryUploadResult[];
  processedAttributes: { attributeValueId: string }[];
};

/* ================= FILE SPLIT ================= */
export const splitFiles = (files: FileType[] = []) => {
  const productImages: FileType[] = [];
  const variantImages: Record<number, FileType[]> = {};

  for (const file of files) {
    if (file.fieldname === "images") {
      productImages.push(file);
      continue;
    }

    const match = file.fieldname.match(/variantImages_(\d+)/);
    if (match?.[1]) {
      const index = Number(match[1]);
      if (!variantImages[index]) variantImages[index] = [];
      variantImages[index].push(file);
    }
  }

  return { productImages, variantImages };
};

/* ================= CLOUDINARY UPLOAD ================= */
export const uploadProductImages = async (
  files: FileType[] = [],
): Promise<CloudinaryUploadResult[]> => {
  return Promise.all(
    files.map(async (file, index) => {
      const res = await uploadToCloudinary(file);
      if (!res?.secure_url) throw new Error("Cloudinary upload failed");
      return {
        url: res.secure_url,
        publicId: res.public_id,
        isMain: index === 0,
        type: "image",
      };
    }),
  );
};

export const uploadVariantImages = async (
  variantImages: Record<number, FileType[]>,
) => {
  const result: Record<number, CloudinaryUploadResult[]> = {};

  for (const [index, files] of Object.entries(variantImages)) {
    result[Number(index)] = await Promise.all(
      files.map(async (file, i) => {
        const res = await uploadToCloudinary(file);
        if (!res?.secure_url) throw new Error("Cloudinary upload failed");
        return {
          url: res.secure_url,
          publicId: res.public_id,
          type: "image",
          isMain: i === 0,
        };
      }),
    );
  }
  return result;
};

/* ================= PAGINATION & FILTERS ================= */
export const getPagination = (q: ProductFilterDTO) => {
  const page = Number(q.page ?? 1);
  const take = Number(q.limit ?? 20);
  return { page, take, skip: (page - 1) * take };
};

export const buildFilters = (q: ProductFilterDTO): Prisma.ProductWhereInput => {
  const where: Prisma.ProductWhereInput = {
    isDeleted: false,
    status: "ACTIVE",
  };

    if (q.storeId) {
    where.storeId = q.storeId;
  }

  // 1. Name or Brand Search (Global Search)
  if (q.name) {
    where.OR = [
      { name: { contains: q.name, mode: "insensitive" } },
      { brand: { contains: q.name, mode: "insensitive" } },
    ];
  }

  // 2. Specific Brand Filter (?brand=FitPro)
  if (q.brand) {
    where.brand = {
      equals: q.brand,
      mode: "insensitive",
    };
  }

  // 3. Category Filter
  if (q.categoryId) {
    where.categoryId = q.categoryId;
  }

  // 4. Price Range Filter (Filtering via nested variants)
  if (q.minPrice || q.maxPrice) {
    where.variants = {
      some: {
        price: {
          gte: q.minPrice ? Number(q.minPrice) : undefined,
          lte: q.maxPrice ? Number(q.maxPrice) : undefined,
        },
      },
    };
  }

  return where;
};

export const getOrderBy = (q: ProductFilterDTO): Prisma.ProductOrderByWithRelationInput => {
  const sortOrder = q.sortOrder === "asc" ? "asc" : "desc";

  // Sort by Name
  if (q.sortBy === "name") return { name: sortOrder };

  // Sort by Price (Requires a slightly different approach depending on Prisma version,
  // but standard is sorting by the product's main record or createdAt)
  if (q.sortBy === "price") {
    // Usually, you'd sort by a 'basePrice' field on the Product model itself
    // if you want efficient sorting. If not, stick to createdAt.
    return { createdAt: sortOrder };
  }

  return { createdAt: "desc" }; // Default
};

/* ================= SYNC PRODUCT MEDIA ================= */
export const syncProductMedia = async (
  productId: string,
  existingMedia: ProductMediaInput[],
  newMedia: ProductMediaInput[],
) => {
  // 1. Delete media not present in existingMedia list
  const existingIds = existingMedia.map((m) => m.id).filter((id): id is string => Boolean(id));
  await prisma.productMedia.deleteMany({
    where: {
      productId,
      id: { notIn: existingIds },
    },
  });

  // 2. Create new media
  if (newMedia.length > 0) {
    await prisma.productMedia.createMany({
      data: newMedia.map((m) => ({ ...m, productId })),
    });
  }
};

/* ================= SYNC VARIANTS ================= */
export const syncVariants = async (productId: string, variants: ProcessedVariant[]) => {
  // For a clean update, we delete old variants and create new ones.
  // NOTE: If you have Order Items linked to Variants, use 'upsert' by SKU instead.

  // 1. Clear old variants (Prisma will cascade delete variantMedia and variantAttributes)
  await prisma.productVariant.deleteMany({ where: { productId } });

  // 2. Create new ones with processed attributes
  for (const v of variants) {
    await prisma.productVariant.create({
      data: {
        productId,
        sku: v.sku,
        price: Number(v.price),
        basePrice: Number(v.basePrice || 0),
        stock: Number(v.stock || 0),
        weight: Number(v.weight || 0),
        isDefault:  v.isDefault === true,
        variantMedia: {
          create: v.media || [],
        },
        attributes: {
          create: v.processedAttributes, // These are the IDs from the upsert logic
        },
      },
    });
  }
};
