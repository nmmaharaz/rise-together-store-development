import { Product, ProductMedia, ProductVariant, Category, Store } from "@prisma/client";



/* ================= TYPES ================= */
// Using 'any' for variants because of the deep 4-level nesting (Attribute -> Value -> Link)
export type ProductFromDB = Product & {
  productMedia: ProductMedia[];
  variants: any[]; 
  category?: Category | null;
  store?: Store | null;
};

type VariantAttribute = {
  attributeValue?: {
    value?: string;
    attribute?: {
      name?: string;
    };
  };
};

/* ================= INCLUDES (THE CRITICAL FIX) ================= */

/**
 * Shared nested include for attributes.
 * This is used in multiple places to ensure we always get the actual names/values.
 */
const attributeInclude = {
  include: {
    attributeValue: {
      include: {
        attribute: true,
      },
    },
  },
};

export const productInclude = {
  productMedia: true,
  category: true,
  variants: {
    include: {
      variantMedia: true,
      attributes: attributeInclude,
    },
  },
};

export const productSlugInclude = {
  productMedia: true,
  category: true,
  store: true,
  variants: {
    include: {
      variantMedia: true,
      attributes: attributeInclude,
    },
  },
};

/* ================= FORMATTERS ================= */

/**
 * Helper to safely extract attributes from the nested Prisma structure
 */
const mapAttributes = (attributes: VariantAttribute[]) => {
  return (attributes || []).map((va) => ({
    // Access: VariantAttribute -> AttributeValue -> Attribute -> name
    name: va.attributeValue?.attribute?.name || "Unknown",
    value: va.attributeValue?.value || "Unknown",
  }));
};

/**
 * Formatter for product cards/lists (Simplified)
 */
export const formatProduct = (p: ProductFromDB) => {
  if (!p) return null;
  const firstVariant = p.variants?.[0] || null;

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    status: p.status,
    // main image from the productMedia array
    image: p.productMedia?.find((m: any) => m.isMain)?.url || p.productMedia?.[0]?.url || null,

    variant: firstVariant
      ? {
          id: firstVariant.id,
          sku: firstVariant.sku,
          price: firstVariant.price,
          basePrice: firstVariant.basePrice,
          stock: firstVariant.stock,
         
          
        }
      : null,
    
  };
};

/**
 * Formatter for product details (Full data for Slug page)
 */
export const formatProductSlug = (p: ProductFromDB) => {
  if (!p) return null;

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    description: p.description,
    status: p.status,
    isFeatured: p.isFeatured,
    categoryId: p.categoryId,
    category: {
      id: p.category?.id,
      name: p.category?.name,
    },
    store: {
      id: p.store?.id,
      name: p.store?.name,
    },

    productMedia: (p.productMedia || []).map((m: any) => ({
      
      url: m.url,
      isMain: m.isMain,
      type: m.type,
      
    })),

    variants: (p.variants || []).map((v: any) => ({
      id: v.id,
      sku: v.sku,
      price: v.price,
      basePrice: v.basePrice,
      stock: v.stock,
      isDefault: v.isDefault,
      weight: v.weight ?? null,

      variantMedia: (v.variantMedia || []).map((vm: any) => ({
        
        url: vm.url,
        type: vm.type,
        isMain: vm.isMain,
        
      })),

      attributes: mapAttributes(v.attributes),
    })),
  };
};

/* ================= SELECTS ================= */

// Use this for findMany where you want to limit initial payload size
export const productPopulateSelect = {
  id: true,
  name: true,
  slug: true,
  brand: true,
  status: true,
  isFeatured: true,
  productMedia: true,
  variants: {
    include: {
      variantMedia: true,
      attributes: attributeInclude,
    },
  },
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
};