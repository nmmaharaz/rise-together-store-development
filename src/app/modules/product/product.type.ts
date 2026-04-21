export type ProductStatus = "ACTIVE" | "INACTIVE" | "DRAFT";

/* ================= SEARCH QUERY ================= */
export interface SearchQuery {
  name?: string;
  categoryId?: string;
  page?: number;
  limit?: number;

  // FIX: Prisma-safe sorting
  sortBy?: "name" | "createdAt" | "price";
  sortOrder?: "asc" | "desc";
}

/* ================= VARIANT ATTRIBUTE ================= */
export interface ProductVariantAttributeDTO {
  attributeName: string; // e.g. Color
  value: string;         // e.g. Red
}

/* ================= VARIANT MEDIA ================= */
export interface ProductVariantMediaDTO {
  url: string;
  publicId?: string | null;
  type: "image" | "video";
  isMain?: boolean;
}

/* ================= VARIANT DTO ================= */
export interface ProductVariantDTO {
  sku: string;
  price: number;
  basePrice?: number | null;
  stock?: number;
  isDefault?: boolean;

  // FIX: missing in your old type
  attributes?: ProductVariantAttributeDTO[];

  // optional (used internally after upload)
  media?: ProductVariantMediaDTO[];
}

/* ================= CREATE PRODUCT DTO ================= */
export interface CreateProductDTO {
  name: string;
  description?: string;
  brand?: string;

  storeId: string;
  categoryId: string;

  tags?: string[];
  status?: ProductStatus;
  isFeatured?: boolean;

  variants: ProductVariantDTO[];
}

/* ================= UPDATE PRODUCT DTO ================= */
export type UpdateProductDTO = {
  name?: string;
  description?: string;
  brand?: string;
  tags?: string[];
  status?: ProductStatus;
  isFeatured?: boolean;
  categoryId?: string;
  variants?: any[];
  // ADD THIS FIELD
  productMedia?: {
    id?: string;
    url: string;
    isMain?: boolean;
    type: string;
    publicId?: string;
  }[];
};

/* ================= PRODUCT MEDIA ================= */
export interface ProductMediaDTO {
  url: string;
  publicId?: string | null;
  type: "image" | "video";
  isMain?: boolean;
}

/* ================= FILTER DTO ================= */
export interface ProductFilterDTO extends SearchQuery {
  minPrice?: number;
  maxPrice?: number;
  brand?: string;
  inStock?: boolean;
    storeId?: string;
}

/* ================= INTERNAL FILE TYPE ================= */
export type FileType = Express.Multer.File;

/* ================= CLOUDINARY RESULT ================= */
export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  isMain: boolean;
  type: "image";
}

