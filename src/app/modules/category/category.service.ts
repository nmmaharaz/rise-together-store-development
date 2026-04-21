import { prisma } from "../../lib/prisma";
import { generateUniqueSlug } from "../../helpers/generateUniqueSlug";
import {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./category.validation";
import { JwtPayload } from "jsonwebtoken"

import {
  deleteFromCloudinary,
  uploadToCloudinary,
} from "../../../utils/cloudinary";
import { handleCategoryImage } from "./category.image.helper";

// 1. Create Category WITH IMAGE
export const createCategory = async (
  data: CreateCategoryInput,
  file?: Express.Multer.File,
  userId?: string,
) => {
  if (!data?.name) {
    throw new Error("Name is required");
  }
  const user = await prisma.user.findUnique({ where: { id: userId } })

  if (!user?.storeId) {
    throw new Error("User does not have a store associated");
  }

  const slug = await generateUniqueSlug(data.name, prisma.category);

  const { image, publicId } = await handleCategoryImage(file);

  return await prisma.category.create({
    data: {
      name: data.name,
      storeId: user.storeId,
      description: data.description,
      metaTitle: data.metaTitle,
      metaDescription: data.metaDescription,
      isActive: data.isActive ?? true,
      slug,
      image,
      publicId,
    },
  });
};

// 2. Get All Active Categories (Not Deleted)
export const getAllCategories = async (
  searchTerm: string,
  storeType: string,
  userId: string
) => {
  // const { storeType, searchTerm } = query;
  const user = await prisma.user.findUnique({
    where: { id: userId },
  })
  if (!user) {
    throw new Error("User not found");
  }
  return await prisma.category.findMany({
    where: {
      isDeleted: false,
      ...(user?.storeId && { storeId: user?.storeId }),
      ...(storeType && { storeType }),
      ...(searchTerm && {
        OR: [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { description: { contains: searchTerm, mode: "insensitive" } },
        ],
      }),
    },
    include: {
      _count: {
        select: { product: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

// 3. Get Category By Id
export const getCategoryById = async (id: string) => {
  return await prisma.category.findFirst({
    where: {
      id,
      isDeleted: false,
    },
    include: {
      product: {
        take: 10,
        where: { isDeleted: false },
      },
    },
  });
};

// 2. Update Category WITH IMAGE REPLACE
export const updateCategory = async (
  id: string,
  data: UpdateCategoryInput,
  file?: Express.Multer.File,
) => {
  const existing = await prisma.category.findUnique({ where: { id } });

  if (!existing) throw new Error("Category not found");

  let updateData: any = {
    name: data.name,
    description: data.description,
    metaTitle: data.metaTitle,
    metaDescription: data.metaDescription,
    isActive: data.isActive,
  };

  // ✅ slug update
  if (data.name) {
    updateData.slug = await generateUniqueSlug(data.name, prisma.category);
  }

  // ✅ reusable image handler (NOW FROM EXTERNAL FILE)
  const { image, publicId } = await handleCategoryImage(
    file,
    existing.publicId,
    existing.image,
  );

  updateData.image = image;
  updateData.publicId = publicId;
  return await prisma.category.update({
    where: { id },
    data: updateData,
  });
};

// 5. Soft Delete (Trash)
export const softDeleteCategory = async (id: string) => {
  return await prisma.category.update({
    where: { id },
    data: {
      isDeleted: true,
      isActive: false,
    },
  });
};

// 6. Get Trashed Categories
export const getTrashedCategories = async () => {
  return await prisma.category.findMany({
    where: { isDeleted: true },
  });
};

// 7. Restore Category
export const restoreCategory = async (id: string) => {
  return await prisma.category.update({
    where: { id },
    data: {
      isDeleted: false,
      isActive: true,
    },
  });
};

// 3. DELETE CATEGORY + IMAGE
export const deleteCategory = async (id: string) => {
  const existing = await prisma.category.findUnique({ where: { id } });

  if (!existing) throw new Error("Category not found");

  // 🔥 delete image from cloudinary
  if (existing.publicId) {
    await deleteFromCloudinary(existing.publicId);
  }

  return await prisma.category.delete({
    where: { id },
  });
};

// 9. Status Update (Enable/Disable)
export const updateCategoryStatus = async (id: string, isActive: boolean) => {
  return await prisma.category.update({
    where: { id },
    data: { isActive },
  });
};
