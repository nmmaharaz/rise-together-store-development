import { prisma } from "../../lib/prisma";
import {
  CreateCourierInput,
  UpdateCourierInput,
  CourierIdParam,
} from "./courier.validation";
 import httpStatus from "http-status";
import ApiError from "../../../utils/apiErrors";

/**
 * Get all couriers
 */
export async function getAllCouriersService() {
  const couriers = await prisma.courier.findMany({
    orderBy: { createdAt: "desc" },
  });

  return {
    success: true,
    data: couriers,
  };
}

/**
 * Get single courier by ID
 */
export async function getCourierByIdService(params: CourierIdParam) {
  const { id } = params;

  const courier = await prisma.courier.findUnique({
    where: { id },
    include: {
      vendorCouriers: {
        include: {
          store: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });



if (!courier) {
  throw new ApiError(httpStatus.NOT_FOUND, "Courier not found");
}

  return {
    success: true,
    data: courier,
  };
}

/**
 * Create new courier
 */
export async function createCourierService(data: CreateCourierInput) {
  const { name, code, apiBaseUrl, isActive } = data;

  // Check if courier code already exists
  const existingCourier = await prisma.courier.findUnique({
    where: { code },
  });

  if (existingCourier) {
     throw new ApiError(httpStatus.NOT_FOUND, "Courier with this code already exists");
  }

  const courier = await prisma.courier.create({
    data: {
      name,
      code,
      apiBaseUrl: apiBaseUrl || null, // Convert undefined to null
      isActive: isActive ?? true,
    },
  });

  return {
    success: true,
    message: "Courier created successfully",
    data: courier,
  };
}

/**
 * Update courier
 */
export async function updateCourierService(
  params: CourierIdParam,
  data: UpdateCourierInput,
) {
  const { id } = params;

  // Check if courier exists
  const existingCourier = await prisma.courier.findUnique({
    where: { id },
  });

  if (!existingCourier) {
     throw new ApiError(httpStatus.NOT_FOUND, "Courier not found");
  }

  // If updating code, check for duplicates
  if (data.code && data.code !== existingCourier.code) {
    const duplicateCourier = await prisma.courier.findUnique({
      where: { code: data.code },
    });

    if (duplicateCourier) {
      throw new Error("Courier with this code already exists");
    }
  }

  const updatedCourier = await prisma.courier.update({
    where: { id },
    data: {
      ...(data.name && { name: data.name }),
      ...(data.code && { code: data.code }),
      ...(data.apiBaseUrl !== undefined && {
        apiBaseUrl: data.apiBaseUrl || null, // Convert undefined/empty to null
      }),
      ...(typeof data.isActive === "boolean" && { isActive: data.isActive }),
    },
  });

  return {
    success: true,
    message: "Courier updated successfully",
    data: updatedCourier,
  };
}

/**
 * Delete courier (soft delete by deactivating)
 */
export async function deleteCourierService(params: CourierIdParam) {
  const { id } = params;

  const courier = await prisma.courier.findUnique({
    where: { id },
  });

  if (!courier) {
    throw new ApiError(httpStatus.NOT_FOUND, "Courier not found");
  }

  // Soft delete: deactivate
  await prisma.courier.update({
    where: { id },
    data: { isActive: false },
  });

  // Or hard delete (use with caution - will fail if vendors use this courier)
  // await prisma.courier.delete({ where: { id } });

  return {
    success: true,
    message: "Courier deactivated successfully",
  };
}

/**
 * Toggle courier active status
 */
export async function toggleCourierStatusService(params: CourierIdParam) {
  const { id } = params;

  const courier = await prisma.courier.findUnique({
    where: { id },
  });



if (!courier) {
  throw new ApiError(httpStatus.NOT_FOUND, "Courier not found");
}

  const updated = await prisma.courier.update({
    where: { id },
    data: { isActive: !courier.isActive },
  });

  return {
    success: true,
    message: `Courier ${updated.isActive ? "activated" : "deactivated"} successfully`,
    data: updated,
  };
}
