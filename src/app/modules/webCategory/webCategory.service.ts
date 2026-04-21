// webCategory.service.ts

import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";
import httpStatus from "http-status";
import { generateUniqueSlug } from "../../helpers/generateUniqueSlug";

const createWebCategory = async (payload: {
  name: string;
  slug: string;
  description?: string;
}) => {
  const slug = await generateUniqueSlug(payload.name, prisma.webCategory);

  const isExist = await prisma.webCategory.findUnique({
    where: { slug: slug },
  });

  if (isExist) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Slug already exists");
  }

  const result = await prisma.webCategory.create({
    data: { ...payload, slug },
  });

  return result;
};

const getAllWebCategories = async () => {
  return prisma.webCategory.findMany({
    orderBy: { createdAt: "desc" },
  });
};

const getSingleWebCategory = async (slug: string) => {
  const result = await prisma.webCategory.findUnique({
    where: { slug },
  });

  if (!result) {
    throw new ApiError(httpStatus.NOT_FOUND, "Web category not found");
  }

  return result;
};

const updateWebCategoryById = async (
  id: string,
  payload: {
    name?: string;
    slug?: string;
    description?: string;
  }
) => {
  const existing = await prisma.webCategory.findUnique({ where: { id } });

  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "Web category not found");
  }

  const updateData: { name?: string; slug?: string; description?: string } = { ...payload };

  if (payload.name && !payload.slug) {
    updateData.slug = await generateUniqueSlug(payload.name, prisma.webCategory);
  }

  if (payload.slug) {
    const isSlugTaken = await prisma.webCategory.findFirst({
      where: { slug: payload.slug, id: { not: existing.id } },
      select: { id: true },
    });

    if (isSlugTaken) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Slug already exists");
    }
  }

  const result = await prisma.webCategory.update({
    where: { id },
    data: updateData,
  });

  return result;
};

const deleteWebCategoryById = async (id: string) => {
  const existing = await prisma.webCategory.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "Web category not found");
  }

  await prisma.webCategory.delete({
    where: { id },
  });

  return null;
};

export const WebCategoryService = {
  createWebCategory,
  getAllWebCategories,
  getSingleWebCategory,
  updateWebCategoryById,
  deleteWebCategoryById,
};
