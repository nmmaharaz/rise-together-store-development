import getVendorStoreId from "../../helpers/getVendorStoreId";
import { prisma } from "../../lib/prisma";
import {
  AddVendorCourierInput,
  StoreIdParam,
  UpdateVendorCourierInput,
  VendorCourierIdParam,
} from "./vendorCourier.validation";

// Get all couriers with vendor's configuration status

export async function getVendorCouriersService(
  params: StoreIdParam,
  userId: string,
) {
  const storeId = await getVendorStoreId(userId!);

  // Verify store belongs to user
  const store = await prisma.store.findFirst({
    where: {
      id: storeId,
      userId,
    },
  });

  if (!store) {
    throw new Error("Store not found or unauthorized");
  }

  // Get all active couriers
  const allCouriers = await prisma.courier.findMany({
    where: { isActive: true },
  });

  // Get vendor's configured couriers
  const vendorCouriers = await prisma.vendorCourier.findMany({
    where: { storeId },
    include: { courier: true },
  });

  // Merge data
  const couriersWithStatus = allCouriers.map((courier) => {
    const vendorCourier = vendorCouriers.find(
      (vc) => vc.courierId === courier.id,
    );
    return {
      ...courier,
      isConfigured: !!vendorCourier,
      vendorCourierId: vendorCourier?.id,
      isActive: vendorCourier?.isActive ?? false,
      hasCredentials: !!(vendorCourier?.apiKey && vendorCourier?.apiSecret),
    };
  });

  return {
    success: true,
    data: couriersWithStatus,
  };
}

// Add courier credentials for store

export async function addVendorCourierService(
  params: StoreIdParam,
  data: AddVendorCourierInput,
  userId: string,
) {
  const storeId = await getVendorStoreId(userId!);
  const { courierId, apiKey, apiSecret, storeIdPathao } = data;

  // Verify store ownership
  const store = await prisma.store.findFirst({
    where: {
      id: storeId,
      userId,
    },
  });

  console.log(
    `Adding courier credentials for store ${storeId} and courier ${courierId} store found: ${store}`,
  );

  if (!store) {
    throw new Error("Store not found or unauthorized");
  }

  // Verify courier exists
  const courier = await prisma.courier.findUnique({
    where: { id: courierId },
  });

  if (!courier) {
    throw new Error("Courier not found");
  }

  // Create or update vendor courier
  const vendorCourier = await prisma.vendorCourier.upsert({
    where: {
      storeId_courierId: {
        storeId,
        courierId,
      },
    },
    update: {
      apiKey,
      apiSecret,
      storeIdPathao,
      isActive: true,
    },
    create: {
      storeId,
      courierId,
      apiKey,
      apiSecret,
      storeIdPathao,
      isActive: true,
    },
    include: { courier: true },
  });

  return {
    success: true,
    message: "Courier credentials saved successfully",
    data: vendorCourier,
  };
}

/**
 * Update vendor courier credentials
 */
export async function updateVendorCourierService(
  params: VendorCourierIdParam,
  data: UpdateVendorCourierInput,
  userId: string,
) {
  const { storeId, id } = params;

  // Verify ownership
  const vendorCourier = await prisma.vendorCourier.findFirst({
    where: {
      id,
      storeId,
      store: { userId },
    },
  });

  if (!vendorCourier) {
    throw new Error("Vendor courier not found or unauthorized");
  }

  // Update
  const updated = await prisma.vendorCourier.update({
    where: { id },
    data: {
      ...(data.apiKey && { apiKey: data.apiKey }),
      ...(data.apiSecret && { apiSecret: data.apiSecret }),
      ...(typeof data.isActive === "boolean" && { isActive: data.isActive }),
    },
    include: { courier: true },
  });

  return {
    success: true,
    message: "Courier updated successfully",
    data: updated,
  };
}

/**
 * Delete/deactivate vendor courier
 */
export async function deleteVendorCourierService(
  params: VendorCourierIdParam,
  userId: string,
) {
  const { storeId, id } = params;

  // Verify ownership
  const vendorCourier = await prisma.vendorCourier.findFirst({
    where: {
      id,
      storeId,
      store: { userId },
    },
  });

  if (!vendorCourier) {
    throw new Error("Vendor courier not found or unauthorized");
  }

  // Soft delete: deactivate
  await prisma.vendorCourier.update({
    where: { id },
    data: { isActive: false },
  });

  // Or hard delete:
  // await prisma.vendorCourier.delete({ where: { id } });

  return {
    success: true,
    message: "Courier removed successfully",
  };
}
