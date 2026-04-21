import { prisma } from "../../lib/prisma";
import * as Helper from "./product.helper";
import * as Response from "./product.response";
import { CacheService } from "../../../utils/cacheService";
import { deleteFromCloudinary } from "../../../utils/cloudinary";
import {
  CreateProductDTO,
  ProductFilterDTO,
  SearchQuery,
  UpdateProductDTO,
  
  
} from "./product.type";
import { generateUniqueSlug } from "../../helpers/generateUniqueSlug";
import { Prisma, ProductStatus } from "@prisma/client";


/* ================= CREATE ================= */
type CreateProductInput = {
  body: CreateProductDTO;
  files: Express.Multer.File[];
};


export const createProduct = async ({ body, files }: CreateProductInput) => {
  /* ================= 1. PARALLEL PREPARATION ================= */
  // Splitting files into Product and Variant buckets
  const { productImages, variantImages } = Helper.splitFiles(files);

  /**
   * We run these three tasks in parallel. 
   * This significantly reduces the total execution time, 
   * preventing "Socket Hang Up" errors in Postman.
   */
  const [productMedia, uploadedVariantImages, slug] = await Promise.all([
    Helper.uploadProductImages(productImages),
    Helper.uploadVariantImages(variantImages),
    generateUniqueSlug(body.name, prisma.product),
  ]);

  /* ================= 2. DATABASE TRANSACTION ================= */
  /**
   * We use $transaction to ensure that if any part of the creation fails, 
   * no partial data is left in the database.
   * Increased timeout to 20s to handle complex loops.
   */
  const productData = await prisma.$transaction(async (tx) => {
    
    /* ----- PRE-PROCESS ATTRIBUTES ----- */
    const variantsWithProcessedAttributes = await Promise.all(
      (body.variants || []).map(async (v: any, index: number) => {
        const attributeLinks = await Promise.all(
          (v.attributes || []).map(async (a: any) => {
            // Ensure Attribute (e.g., "Color") exists
            const attribute = await tx.attribute.upsert({
              where: { name: a.attribute },
              update: {},
              create: { name: a.attribute },
            });

            // Ensure Value (e.g., "Red") exists for that Attribute
            const attrValue = await tx.attributeValue.upsert({
              where: {
                attributeId_value: { attributeId: attribute.id, value: a.value },
              },
              update: {},
              create: { attributeId: attribute.id, value: a.value },
            });

            return { attributeValueId: attrValue.id };
          })
        );

        return {
          ...v,
          processedAttributes: attributeLinks,
          media: uploadedVariantImages[index] || [],
        };
      })
    );

    /* ----- CREATE PRODUCT RECORD ----- */
    return await tx.product.create({
      data: {
        name: body.name,
        slug,
        description: body.description,
        brand: body.brand,
        tags: body.tags ?? [],
        status: (body.status as ProductStatus) ?? "ACTIVE",
        isFeatured: body.isFeatured ?? false,
        storeId: body.storeId,
        categoryId: body.categoryId,
        productMedia: { create: productMedia },
        variants: {
          create: variantsWithProcessedAttributes.map((v) => ({
            sku: v.sku,
            price: Number(v.price),
            basePrice: Number(v.basePrice ?? 0),
            stock: Number(v.stock ?? 0),
            weight: Number(v.weight ?? 0),
            isDefault: v.isDefault ?? false,
            variantMedia: { create: v.media },
            attributes: {
              create: v.processedAttributes,
            },
          })),
        },
      },
      select: { id: true }, // We only need the ID for the final fetch
    });
  }, {
    timeout: 20000 // 20 second transaction timeout
  });

  /* ================= 3. CACHE & FINAL RESPONSE ================= */
  // Clear related caches
  await CacheService.deletePattern("products:*");

  // Fetch the fully populated product using your standard response includes
  const finalProduct = await prisma.product.findUnique({
    where: { id: productData.id },
    include: Response.productSlugInclude, 
  });

  if (!finalProduct) throw new Error("Failed to retrieve product after creation");

  // Format and return the clean API response
  return Response.formatProduct(finalProduct as any);
};


/* ================= GET LIST ================= */
export const buildFilters = (query: ProductFilterDTO) => {
  const where: Prisma.ProductWhereInput = {
    isDeleted: false,
  };
    if (query.storeId) {
    where.storeId = query.storeId;
  }

  return where;
};

export const getProducts = async (query: ProductFilterDTO) => {
    const { skip, take, page } = Helper.getPagination(query);
  const where = Helper.buildFilters(query);

  // 2. Query Database with the FIXED productInclude
  const products = await prisma.product.findMany({
    where,
    include: Response.productInclude, // This now includes attributes -> values -> names
    skip,
    take,
    orderBy: Helper.getOrderBy(query),
  });

  const total = await prisma.product.count({ where });

  // 3. Format using the FIXED formatter
  return {
    data: products.map(Response.formatProduct),
    meta: { 
      total, 
      page, 
      limit: take,
      totalPages: Math.ceil(total / take)
    },
  };
};


/* ================= GET BY SLUG ================= */
export const getProductBySlug = async (slug: string) => {
  const product = await prisma.product.findFirst({
    where: { slug, isDeleted: false },
    include: Response.productSlugInclude,
  });

  return product ? Response.formatProductSlug(product) : null;
};

/* ================= CATEGORY PRODUCTS ================= */
export const getProductsByCategoryName = async (categoryName: string) => {
  if (!categoryName) throw new Error("Category name is required");

  const products = await prisma.product.findMany({
    where: {
      isDeleted: false,
      status: "ACTIVE",
      category: {
        name: {
          equals: categoryName,
          mode: "insensitive",
        },
      },
    },
    include: Response.productInclude,
    orderBy: { createdAt: "desc" },
  });

  return products.map((p) =>
    Response.formatProduct(p as Response.ProductFromDB)
  );
};

/* ================= UPDATE ================= */
export const updateProduct = async (id: string, body: UpdateProductDTO, files: Express.Multer.File[]) => {
  /* ================= EXISTING CHECK ================= */
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { productMedia: true },
  });

  if (!existing) throw new Error("Product not found");

  /* ================= FILE SPLIT ================= */
  const { productImages, variantImages } = Helper.splitFiles(files || []);

  const uploadedProductMedia = await Helper.uploadProductImages(productImages);

  /* ================= PROCESS VARIANTS ================= */
  let processedVariants: any[] = [];

  if (Array.isArray(body.variants)) {
    const uploadedVariantImages = await Helper.uploadVariantImages(variantImages);

    processedVariants = await Promise.all(
      body.variants.map(async (v: any, index: number) => {
        /* ===== VALIDATION ===== */
        if (!v.sku) throw new Error("Variant SKU is required");

        /* ===== ATTRIBUTES PROCESS ===== */
        let attributeLinks: any[] = [];

        if (Array.isArray(v.attributes)) {
          attributeLinks = await Promise.all(
            v.attributes.map(async (a: any) => {
              if (!a?.name || !a?.value) {
                throw new Error("Attribute name and value are required");
              }

              const attribute = await prisma.attribute.upsert({
                where: { name: a.name },
                update: {},
                create: { name: a.name },
              });

              const attrValue = await prisma.attributeValue.upsert({
                where: {
                  attributeId_value: {
                    attributeId: attribute.id,
                    value: a.value,
                  },
                },
                update: {},
                create: {
                  attributeId: attribute.id,
                  value: a.value,
                },
              });

              return { attributeValueId: attrValue.id };
            })
          );
        }

        return {
          id: v.id, // important for update
          sku: v.sku,
          price: Number(v.price) || 0,
          basePrice: v.basePrice ? Number(v.basePrice) : null,
          stock: Number(v.stock) || 0,
          isDefault: Boolean(v.isDefault),
          weight: v.weight ? Number(v.weight) : null,

          processedAttributes: attributeLinks,
          media: uploadedVariantImages[index] || [],
        };
      })
    );
  }

  /* ================= UPDATE PRODUCT ================= */
  await prisma.product.update({
    where: { id },
    data: {
      name: body.name ?? existing.name,
      description: body.description ?? existing.description,
      brand: body.brand ?? existing.brand,
      tags: body.tags ?? existing.tags,
      status: (body.status as ProductStatus) ?? existing.status,
      isFeatured: body.isFeatured ?? existing.isFeatured,
      categoryId: body.categoryId ?? existing.categoryId,
    },
  });

 /* ================= SYNC PRODUCT MEDIA ================= */
if (uploadedProductMedia.length > 0 || body.productMedia) {
  // 1. delete old images from cloudinary first
  if (existing.productMedia?.length) {
    await Promise.all(
      existing.productMedia.map(async (img) => {
        if (img.publicId) {
          await deleteFromCloudinary(img.publicId);
        }
      }),
    );
  }

  // 2. sync DB (replace old records)
  await Helper.syncProductMedia(
    id,
    body.productMedia ?? [],
    uploadedProductMedia,
  );
}

  /* ================= CLEAR CACHE ================= */
  await CacheService.deletePattern("products:*");

  /* ================= CLEAN RESPONSE ================= */
  const product = await prisma.product.findUnique({
    where: { id },
    include: Response.productSlugInclude,
  });

  return Response.formatProductSlug(product as any);
};

/* ================= SOFT DELETE ================= */
export const softDeleteProduct = async (id: string) => {
  return prisma.product.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
    },
  });
};

/* ================= TRASHED PRODUCTS ================= */
export const getTrashedProducts = async (query?: SearchQuery) => {
  const page = Number(query?.page || 1);
  const limit = Number(query?.limit || 20);

  const [data, total] = await prisma.$transaction([
    prisma.product.findMany({
      where: { isDeleted: true },
      include: {
        category: { select: { name: true, slug: true } },
        productMedia: { take: 1 },
      },
      orderBy: { deletedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where: { isDeleted: true } }),
  ]);

  return {
    data,
    meta: { total, page, limit },
  };
};

/* ================= RESTORE ================= */
export const restoreProduct = async (id: string) => {
  return prisma.product.update({
    where: { id },
    data: {
      isDeleted: false,
      deletedAt: null,
    },
  });
};

/* ================= DELETE (HARD) ================= */
export const deleteProduct = async (id: string) => {
  /* ================= GET ALL VARIANT MEDIA ================= */
  const variants = await prisma.productVariant.findMany({
    where: { productId: id },
    include: { variantMedia: true },
  });

  const productMedia = await prisma.productMedia.findMany({
    where: { productId: id },
    select: { publicId: true },
  });

  /* ================= DELETE FROM DB ================= */
  await prisma.product.delete({ where: { id } });

  /* ================= DELETE PRODUCT MEDIA FROM CLOUDINARY ================= */
  await Promise.all(
    productMedia.map((m) =>
      m.publicId ? deleteFromCloudinary(m.publicId) : null,
    ),
  );

  /* ================= DELETE VARIANT MEDIA FROM CLOUDINARY (FIX) ================= */
  const variantPublicIds = variants.flatMap((v) =>
    v.variantMedia.map((m) => m.publicId).filter(Boolean),
  );

  await Promise.all(
    variantPublicIds.map((publicId) =>
      deleteFromCloudinary(publicId as string),
    ),
  );

  /* ================= CLEAR CACHE ================= */
  await CacheService.deletePattern("products:*");
};

/* ================= ADMIN ================= */
export const getAllProductsAdmin = async (
  status?: "ACTIVE" | "INACTIVE"
) => {
  return prisma.product.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
  });
};

/* ================= STATUS UPDATE ================= */
export const updateProductStatus = async (
  id: string,
  status: "ACTIVE" | "INACTIVE"
) => {
  return prisma.product.update({
    where: { id },
    data: { status },
  });
};

/* ================= FEATURED ================= */
export const getFeaturedProducts = async () => {
  const products = await prisma.product.findMany({
    where: {
      isFeatured: true,
      isDeleted: false,
      status: "ACTIVE",
    },
    include: Response.productInclude,
    take: 10,
    orderBy: { createdAt: "desc" },
  });

  return products.map((p) =>
    Response.formatProduct(p as Response.ProductFromDB)
  );
};

/* ================= BESTSELLERS ================= */
export const getBestsellers = async () => {
  const products = await prisma.product.findMany({
    where: { isDeleted: false, status: "ACTIVE" },
    include: Response.productInclude,
    take: 10,
    orderBy: { totalSales: "desc" },
  });

  return products.map((p) =>
    Response.formatProduct(p as Response.ProductFromDB)
  );
};

/* ================= NEW ARRIVALS ================= */
export const getNewArrivals = async () => {
  const products = await prisma.product.findMany({
    where: { isDeleted: false, status: "ACTIVE" },
    include: Response.productInclude,
    take: 10,
    orderBy: { createdAt: "desc" },
  });

  return products.map((p) =>
    Response.formatProduct(p as Response.ProductFromDB)
  );
};

/* ================= RECOMMENDATIONS ================= */
export const getRecommendations = async (productId: string) => {
  const current = await prisma.product.findFirst({
    where: {
      id: productId,
      status: "ACTIVE",
      isDeleted: false,
    },
    select: { categoryId: true },
  });

  if (!current) return [];

  return prisma.product.findMany({
    where: {
      categoryId: current.categoryId,
      id: { not: productId },
      isDeleted: false,
      status: "ACTIVE",
    },
    select: Response.productPopulateSelect,
    take: 4,
    orderBy: { createdAt: "desc" },
  });
};

/* ================= RECENTLY VIEWED ================= */
export const getRecentlyViewedProducts = async (ids: string[]) => {
  if (!ids?.length) return [];

  const products = await prisma.product.findMany({
    where: {
      id: { in: ids },
      isDeleted: false,
      status: "ACTIVE",
    },
    include: Response.productInclude,
  });

  const orderMap = new Map(ids.map((id, i) => [id, i]));

  products.sort(
    (a, b) =>
      (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0)
  );

  return products.map((p) =>
    Response.formatProduct(p as Response.ProductFromDB)
  );
};