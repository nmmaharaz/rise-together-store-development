import { Request, Response } from "express";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import * as ProductService from "./product.service";
import { getCache, setCache } from "../../../utils/cache";


import { CacheService } from "../../../utils/cacheService";
import { ProductFilterDTO } from "./product.type";


const clearProductCaches = async (id?: string, slug?: string) => {
  const tasks: Promise<any>[] = [
    CacheService.deletePattern("products:*"),
    CacheService.deletePattern("product:slug:*"),
    CacheService.delete("featured-products"),
    CacheService.delete("bestseller-products"),
    CacheService.delete("new-arrival-products"),
  ];

  if (id) tasks.push(CacheService.delete(`product:id:${id}`));
  if (slug) tasks.push(CacheService.delete(`product:slug:${slug}`));

  await Promise.all(tasks);
};

/**
 * API: POST /products
 * Description: Creates a new product.
 * Logic: Handles multipart/form-data for images and variant-specific images,
 * uploads them to Cloudinary, and saves the structured data to the DB.
 */

export const createProduct = catchAsync(async (req: Request, res: Response) => {
  const result = await ProductService.createProduct({
    body: req.body,
    files: req.files as Express.Multer.File[],
  });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Product created successfully",
    data: result,
  });
});

/**
 * API: GET /products
 * Description: Retrieves a paginated/filtered list of products.
 * Logic: Implements "Cache-Aside" pattern. Checks Redis first;  
 
 */
export const getProductsByStore = catchAsync(async (req: Request, res: Response) => {
  const result = await ProductService.getProducts({
    ...req.query as ProductFilterDTO,
    storeId: req.params.storeId as string,  // ← route param overrides query
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Products retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

/**
 * API: GET /products/:slug
 * Description: Gets single product details.
 * Logic:
 * 1. Cache-Aside for product details.
 * 2. Manages 'recentlyViewed' list in cookies (maintains top 10 unique IDs).
 */
export const getProductBySlug = catchAsync(
  async (req: Request, res: Response) => {
    const { slug } = req.params as { slug: string };

    const result = await ProductService.getProductBySlug(slug);
    
    if (!result) {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: "Product not found",
        data: null,
      });
    }

    // --- START: Recently Viewed Logic ---
    const productId = result.id;
    let recentlyViewed: string[] = [];

    // 1. Get existing IDs from cookies
    if (req.cookies?.recentlyViewed) {
      try {
        recentlyViewed = JSON.parse(req.cookies.recentlyViewed);
      } catch (err) {
        recentlyViewed = [];
      }
    }

    // 2. Filter out the current ID if it exists (to move it to the front)
    // 3. Add current ID to the start and limit to top 10
    const updatedList = [
      productId,
      ...recentlyViewed.filter((id: string) => id !== productId),
    ].slice(0, 10);

    // 4. Set the cookie
    res.cookie("recentlyViewed", JSON.stringify(updatedList), {
      httpOnly: true, // Prevents XSS
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
    // --- END: Recently Viewed Logic ---

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Product retrieved successfully",
      data: result,
    });
  },
);

const getProductsByCategoryName = catchAsync(async (req: Request, res: Response) => {
  const { categoryName } = req.params as {categoryName: string};

  const result = await ProductService.getProductsByCategoryName(
    categoryName as string,
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Products retrieved by category successfully",
    data: result,
  });
});

/**
 * API: PUT /products/:id
 * Description: Updates product details and media.
 * Logic: Merges new uploads with existing media .
 */

export const updateProduct = catchAsync(async (req: Request, res: Response) => {
  const {id} = req.params as {id: string};
  const result = await ProductService.updateProduct(
    id,
    req.body,
    req.files as Express.Multer.File[]
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Product updated successfully",
    data: result,
  });
});

/**
 * API: DELETE /products/soft/:id
 * Description: Marks a product as "deleted" (trash) without removing from DB.
 */
const softDeleteProduct = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await ProductService.softDeleteProduct(id);

  await clearProductCaches(id, result.slug);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Product moved to trash successfully",
    data: null,
  });
});

/**
 * API: GET /products/trashed
 * Description: Admin-only view of products in the recycle bin.
 */
const getTrashedProducts = catchAsync(async (req: Request, res: Response) => {
  const { page, limit } = req.query;

  const result = await ProductService.getTrashedProducts({
    page: page ? Number(page) : undefined,
    limit: limit ? Number(limit) : undefined,
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Trashed products retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

/**
 * API: POST /products/restore/:id
 * Description: Recovers a soft-deleted product back to active status.
 */
const restoreProduct = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await ProductService.restoreProduct(id);

  await clearProductCaches(id, result.slug);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Product restored successfully",
    data: result,
  });
});

/**
 * API: DELETE /products/:id
 * Description: PERMANENT delete.
 * Logic: Deletes DB record AND removes all associated images from Cloudinary using Public IDs.
 */
export const deleteProduct = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
  await ProductService.deleteProduct(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Product deleted successfully",
    data: null,
  });
});

/**
 * API: GET /products/admin
 * Description: Admin view to see all products regardless of status (Active/Inactive).
 */
const getAllProductsAdmin = catchAsync(async (req: Request, res: Response) => {
  const { status } = req.query as { status?: "ACTIVE" | "INACTIVE" };

  const result = await ProductService.getAllProductsAdmin(status);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Products retrieved successfully",
    data: result,
  });
});

/**
 * API: PATCH /products/status/:id
 * Description: Toggle product visibility/status and clear cache.
 */
const updateProductStatus = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const { status } = req.body;

  const result = await ProductService.updateProductStatus(id, status);

  await clearProductCaches(id, result.slug);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Product status updated successfully",
    data: result,
  });
});

/**
 * APIs: Specialized List Retrievals
 * Description: Cached fetches for specific groups (Featured, Bestsellers, New Arrivals).
 */

const getFeaturedProducts = catchAsync(async (_req: Request, res: Response) => {
  const cacheKey = "featured-products";
  const cached = await getCache(cacheKey);

  if (cached) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Featured products retrieved from cache",
      data: cached,
    });
  }

  const result = await ProductService.getFeaturedProducts();
  await setCache(cacheKey, result, 120);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Featured products retrieved",
    data: result,
  });
});

const getBestsellers = catchAsync(async (_req: Request, res: Response) => {
  const cacheKey = "bestseller-products";
  const cached = await getCache(cacheKey);

  if (cached) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Bestsellers retrieved from cache",
      data: cached,
    });
  }

  const result = await ProductService.getBestsellers();
  await setCache(cacheKey, result, 120);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Bestsellers retrieved",
    data: result,
  });
});

const getNewArrivals = catchAsync(async (_req: Request, res: Response) => {
  const cacheKey = "new-arrival-products";
  const cached = await getCache(cacheKey);

  if (cached) {
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "New arrivals retrieved from cache",
      data: cached,
    });
  }

  const result = await ProductService.getNewArrivals();
  await setCache(cacheKey, result, 120);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "New arrivals retrieved",
    data: result,
  });
});

/**
 * API: GET /products/recommendations/:id
 * Description: Fetches related products based on a specific product ID.
 */
const getRecommendations = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await ProductService.getRecommendations(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Recommended products retrieved",
    data: result,
  });
});

/**
 * API: GET /products/recently-viewed
 * Description: Reads the product IDs stored in the user's cookies and fetches those product details from the DB.
 */
const getRecentlyViewed = catchAsync(async (req: Request, res: Response) => {
  let ids: string[] = [];

  if (req.cookies?.recentlyViewed) {
    try {
      ids = JSON.parse(req.cookies.recentlyViewed);
    } catch {
      ids = [];
    }
  }

  const products = await ProductService.getRecentlyViewedProducts(ids);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Recently viewed products retrieved",
    data: products,
  });
});

export const productController = {
  createProduct,
  getProductsByStore,
  getProductBySlug,
  getProductsByCategoryName,
  updateProduct,
  deleteProduct,
  restoreProduct,
  softDeleteProduct,
  getTrashedProducts,
  updateProductStatus,
  getFeaturedProducts,
  getBestsellers,
  getNewArrivals,
  getRecommendations,
  getAllProductsAdmin,
  getRecentlyViewed,
};
