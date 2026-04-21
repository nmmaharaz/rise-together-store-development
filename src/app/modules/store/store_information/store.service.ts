// src/store/store.service.ts
import { prisma } from "../../../lib/prisma";
import { CreateStoreInput, UpdateStoreInput } from "./store.validation"; // ✅ import only — no redeclaration below
import ApiError from "../../../../utils/apiErrors";
import slugify from "slugify";
import { IOptions, paginationHelper } from "../../../helpers/paginationHelper";
import { buildSearchConditions } from "../../../helpers/searchHelper";
import httpStatus from "http-status";
import { StoreStatus } from "@prisma/client";
import { AUDIT_ACTIONS, AuditContext } from "../../audit/audit.types";
import { saveAuditLog } from "../../audit/audit.service";
import { generateSlug } from "../../../helpers/slugGenerator";
import {
  deleteFromCloudinary,
  uploadToCloudinary,
} from "../../../../utils/cloudinary";
import { handleStoreLogo } from "./store.image.helper";
import config from "../../../config";
import { generateUniqueSlug } from "../../../helpers/generateUniqueSlug";

const storePublicFields = {
  id: true,
  userId: true,
  categoryId: true,
  name: true,
  slug: true,
  description: true,
  email: true,
  phone: true,
  address: true,
  logo: true,
  businessId: true,
  country: true,
  status: true,
  isActive: true,
};

// ─── Create ───────────────────────────────────────────────────────────────────
const createStore = async (
  payload: CreateStoreInput,
  userId: string,
  ctx: AuditContext,
  file?: Express.Multer.File,
) => {
  // ── Guard: one store per vendor ──────────────────────────────────────────
  const existingStore = await prisma.store.findFirst({
    where: {
      userId,
      isDeleted: false,
    },
    select: { id: true, name: true },
  });

  if (existingStore) {
    throw new ApiError(
      httpStatus.CONFLICT,
      `You already own a store ("${existingStore.name}"). Each vendor is limited to one store.`,
    );
  }

  // Check duplicate store name for this user
  const exists = await prisma.store.findUnique({
    where: { name: payload.name, userId },
  });
  if (exists) throw new ApiError(httpStatus.CONFLICT, "Store name already exists");

  const { logoUrl, publicId } = await handleStoreLogo(file);
    const baseSlug = await generateUniqueSlug(payload.name, prisma.store, "slug");

  let slug = baseSlug;
  let subdomain = baseSlug;
  let count = 1;

  while (true) {
    try {
      const store = await prisma.store.create({
        data: {
          ...payload,
          userId,
          slug,
          subdomain,
          logo: logoUrl,
          publicId,
        },
      });

      return {
        ...store,
        fullDomain: `${subdomain}.${config.frontend_url}`,
      };
    } catch (error: any) {
      if (error.code === "P2002") {
        const target = error.meta?.target || [];

        if (target.includes("slug") || target.includes("subdomain")) {
          if (count > 20) {
            throw new ApiError(500, "Failed to generate unique subdomain");
          }

          slug = `${baseSlug}-${count}`;
          subdomain = `${baseSlug}-${count}`;
          count++;
          continue;
        }
      }

      throw error;
    }
  }
};



// ─── Get All (paginated + search) ─────────────────────────────────────────────
const getAllStores = async (
  searchTerm: string | undefined,
  options: IOptions,
) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);

  const searchCondition = buildSearchConditions(searchTerm, ["name", "email"]);

  const whereConditions = {
    isDeleted: false,
    ...searchCondition,
  };

  const [stores, total] = await Promise.all([
    prisma.store.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: storePublicFields,
    }),
    prisma.store.count({ where: whereConditions }),
  ]);

  return {
    meta: { total, page, limit },
    data: stores,
  };
};

// ─── Get Single ───────────────────────────────────────────────────────────────
const getSingleStoreBySlug = async (slug: string) => {
  const store = await prisma.store.findUnique({
    where: { slug },
    select: storePublicFields,
  });

  if (!store) throw new ApiError(404, "Store not found");

  return store;
};

// ─── Update ───────────────────────────────────────────────────────────────────
const updateStore = async (
  id: string,
  payload: UpdateStoreInput,
  ctx: AuditContext,
  file?: Express.Multer.File,
) => {
  const before = await prisma.store.findUnique({ where: { id } });

  if (!before) {
    throw new ApiError(httpStatus.NOT_FOUND, "Store not found");
  }

  // ✅ IMAGE HANDLING (single reusable call)
  const { logoUrl, publicId } = await handleStoreLogo(
    file,
    before.publicId,
    before.logo,
  );

  // ✅ UPDATE STORE
  const after = await prisma.store.update({
    where: { id },
    data: {
      ...payload,
      logo: logoUrl,
      publicId,
      slug: payload.name ? await generateSlug(payload.name) : before.slug,
    },
  });

  // ✅ AUDIT LOG (unchanged but clean)
  saveAuditLog({
    ...ctx,
    action: AUDIT_ACTIONS.STORE_UPDATED,
    resourceType: "store",
    resourceId: id,
    before,
    after,
  });

  return after;
};

// ─── Change Status ────────────────────────────────────────────────────────────
const changeStoreStatus = async (
  storeId: string,
  newStatus: StoreStatus,
  ctx: AuditContext,
) => {
  const before = await prisma.store.findUnique({ where: { id: storeId } });
  if (!before) throw new ApiError(404, "Store not found");

  const after = await prisma.store.update({
    where: { id: storeId },
    data: {
      status: newStatus,
      isActive: newStatus === StoreStatus.APPROVED,
    },
  });

  saveAuditLog({
    ...ctx,
    action: AUDIT_ACTIONS.STORE_STATUS_CHANGED,
    resourceType: "store",
    resourceId: storeId,
    before: { status: before.status, isActive: before.isActive },
    after: { status: after.status, isActive: after.isActive },
  });

  return after;
};

// ─── Soft Delete ──────────────────────────────────────────────────────────────
// ✅ BUG 4 FIX: added ctx so deletion is tracked in audit log
const softDeleteStore = async (id: string, ctx: AuditContext) => {
  const before = await prisma.store.findUnique({ where: { id } });
  if (!before) throw new ApiError(404, "Store not found");

  const after = await prisma.store.update({
    where: { id },
    data: { isDeleted: true, isActive: false },
  });

  saveAuditLog({
    ...ctx,
    action: AUDIT_ACTIONS.STORE_DELETED,
    resourceType: "store",
    resourceId: id,
    before: { isDeleted: before.isDeleted, isActive: before.isActive },
    after: { isDeleted: after.isDeleted, isActive: after.isActive },
  });

  return after;
};

// ─── Restore ──────────────────────────────────────────────────────────────────
const restoreStore = async (id: string, ctx: AuditContext) => {
  const before = await prisma.store.findUnique({ where: { id } });
  if (!before) throw new ApiError(404, "Store not found");

  const after = await prisma.store.update({
    where: { id },
    data: { isDeleted: false },
  });

  saveAuditLog({
    ...ctx,
    action: AUDIT_ACTIONS.STORE_UPDATED, // restore = an update
    resourceType: "store",
    resourceId: id,
    before: { isDeleted: before.isDeleted },
    after: { isDeleted: after.isDeleted },
  });

  return after;
};

// ─── Hard Delete ──────────────────────────────────────────────────────────────
// ✅ Log BEFORE deleting — after hard delete the record is gone forever
const hardDeleteStore = async (id: string, ctx: AuditContext) => {
  const before = await prisma.store.findUnique({ where: { id } });
  if (!before) throw new ApiError(404, "Store not found");

  if (before.publicId) {
    await deleteFromCloudinary(before.publicId);
  }

  saveAuditLog({
    ...ctx,
    action: AUDIT_ACTIONS.STORE_DELETED,
    resourceType: "store",
    resourceId: id,
    before,
    after: null,
  });

  return prisma.store.delete({ where: { id } });
};

/* ---------------- GET MY STORE ---------------- */
const getMyStore = async (userId: string) => {
  if (!userId) {
    throw new ApiError(400, "User id is required");
  }

  const store = await prisma.store.findFirst({
    where: {
      userId,
      isDeleted: false,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      isActive: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!store) {
    return null;
  }

  return store;
};

// ─── Export ───────────────────────────────────────────────────────────────────
export const StoreService = {
  createStore,
  getAllStores,
  getSingleStoreBySlug,
  updateStore,
  changeStoreStatus,
  softDeleteStore,
  restoreStore,
  hardDeleteStore,
  getMyStore,
};