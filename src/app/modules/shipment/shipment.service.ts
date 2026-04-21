import httpStatus from "http-status";
import ApiError from "../../../utils/apiErrors";
import { prisma } from "../../lib/prisma";
import { ShipmentStatus } from "@prisma/client";
import { pathaoService } from "./service/pathao.service";

const getShipmentById = async (shipmentId: string, userId: string) => {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    include: {
      store: true,
      courier: true,
      order: {
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      },
      statusHistory: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!shipment) {
    throw new ApiError(httpStatus.NOT_FOUND, "Shipment not found");
  }

  if (shipment.store.userId !== userId) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied to this shipment");
  }

  return shipment;
};

const getStoreShipments = async (
  userId: string,
  query: Record<string, unknown>,
) => {
  const stores = await prisma.store.findMany({
    where: { userId },
    select: { id: true },
  });

  const storeIds = stores.map((store) => store.id);

  const where: any = {
    storeId: { in: storeIds },
  };

  if (query.status) {
    where.status = query.status;
  }

  const shipments = await prisma.shipment.findMany({
    where,
    include: {
      courier: true,
      order: {
        select: {
          id: true,
          totalAmount: true,
          paymentMethod: true,
          paymentStatus: true,
          createdAt: true,
        },
      },
      statusHistory: {
        orderBy: { createdAt: "desc" },
        take: 5,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return shipments;
};

const getStoreOwnedShipmentAndCourier = async (shipmentId: string, userId: string) => {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    include: {
      store: true,
      courier: true,
      order: {
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      },
    },
  });

  if (!shipment) {
    throw new ApiError(httpStatus.NOT_FOUND, "Shipment not found");
  }

  if (shipment.store.userId !== userId) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied to this shipment");
  }

  const vendorCourier = await prisma.vendorCourier.findUnique({
    where: {
      storeId_courierId: {
        storeId: shipment.storeId,
        courierId: shipment.courierId,
      },
    },
    include: {
      courier: true,
    },
  });

  if (!vendorCourier || !vendorCourier.isActive) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Courier is not configured for this store",
    );
  }

  if (!vendorCourier.courier.apiBaseUrl) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Courier API base URL is not configured",
    );
  }

  return { shipment, vendorCourier };
};

const getPathaoCities = async (userId: string) => {
  const vendorCourier = await prisma.vendorCourier.findFirst({
    where: {
      isActive: true,
      store: { userId },
      courier: { code: "PATHAO" },
    },
    include: {
      courier: true,
      store: true,
    },
    orderBy: { createdAt: "asc" },
  });

  if (!vendorCourier) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No active Pathao courier configuration found",
    );
  }

  return pathaoService.getCities(
    vendorCourier.storeId,
    vendorCourier.courierId,
    vendorCourier.courier.apiBaseUrl!,
  );
};

const getPathaoZones = async (userId: string, cityId: number) => {
  if (!cityId) {
    throw new ApiError(httpStatus.BAD_REQUEST, "cityId is required");
  }

  const vendorCourier = await prisma.vendorCourier.findFirst({
    where: {
      isActive: true,
      store: { userId },
      courier: { code: "PATHAO" },
    },
    include: {
      courier: true,
      store: true,
    },
    orderBy: { createdAt: "asc" },
  });

  if (!vendorCourier) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No active Pathao courier configuration found",
    );
  }

  return pathaoService.getZones(
    cityId,
    vendorCourier.storeId,
    vendorCourier.courierId,
    vendorCourier.courier.apiBaseUrl!,
  );
};

const getPathaoAreas = async (userId: string, zoneId: number) => {
  if (!zoneId) {
    throw new ApiError(httpStatus.BAD_REQUEST, "zoneId is required");
  }

  const vendorCourier = await prisma.vendorCourier.findFirst({
    where: {
      isActive: true,
      store: { userId },
      courier: { code: "PATHAO" },
    },
    include: {
      courier: true,
      store: true,
    },
    orderBy: { createdAt: "asc" },
  });

  if (!vendorCourier) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No active Pathao courier configuration found",
    );
  }

  return pathaoService.getAreas(
    zoneId,
    vendorCourier.storeId,
    vendorCourier.courierId,
    vendorCourier.courier?.apiBaseUrl!,
  );
};

const getPathaoPricePlan = async (
  userId: string,
  payload: {
    shipmentId?: string;
    itemType?: number;
    deliveryType?: number;
    itemWeightKg?: number;
    recipientCityId?: number;
    recipientZoneId?: number;
  },
) => {
  let storeId: string | undefined;
  let courierId: string | undefined;
  let apiBaseUrl: string | undefined;
  let pathaoStoreId: string | undefined;

  if (payload.shipmentId) {
    const { shipment, vendorCourier } = await getStoreOwnedShipmentAndCourier(
      payload.shipmentId,
      userId,
    );

    storeId = shipment.storeId;
    courierId = shipment.courierId;
    apiBaseUrl = vendorCourier.courier.apiBaseUrl || undefined;
    pathaoStoreId = vendorCourier.storeIdPathao || undefined;

    return pathaoService.getPricePlan({
      storeId,
      courierId,
      apiBaseUrl: apiBaseUrl!,
      pathaoStoreId: pathaoStoreId!,
      itemType: payload.itemType || shipment.itemType || 2,
      deliveryType: payload.deliveryType || shipment.deliveryType || 48,
      itemWeightKg:
        payload.itemWeightKg ||
        shipment.itemWeightKg ||
        Number(((shipment.order.totalWeight || 0) / 1000).toFixed(2)),
      recipientCityId:
        payload.recipientCityId || shipment.recipientCityId || 0,
      recipientZoneId:
        payload.recipientZoneId || shipment.recipientZoneId || 0,
    });
  }

  const vendorCourier = await prisma.vendorCourier.findFirst({
    where: {
      isActive: true,
      store: { userId },
      courier: { code: "PATHAO" },
    },
    include: {
      courier: true,
      store: true,
    },
    orderBy: { createdAt: "asc" },
  });

  if (!vendorCourier) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No active Pathao courier configuration found",
    );
  }

  if (
    !payload.itemWeightKg ||
    !payload.recipientCityId ||
    !payload.recipientZoneId
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "itemWeightKg, recipientCityId and recipientZoneId are required",
    );
  }

  return pathaoService.getPricePlan({
    storeId: vendorCourier.storeId,
    courierId: vendorCourier.courierId,
    apiBaseUrl: vendorCourier.courier.apiBaseUrl!,
    pathaoStoreId: vendorCourier.storeIdPathao!,
    itemType: payload.itemType || 2,
    deliveryType: payload.deliveryType || 48,
    itemWeightKg: payload.itemWeightKg,
    recipientCityId: payload.recipientCityId,
    recipientZoneId: payload.recipientZoneId,
  });
};

const requestPickup = async (shipmentId: string, userId: string) => {
  const { shipment, vendorCourier } = await getStoreOwnedShipmentAndCourier(
    shipmentId,
    userId,
  );
  console.log("Shipment storeId:", shipment.storeId);
  console.log("Shipment courierId:", shipment.courierId);

  if (shipment.status !== ShipmentStatus.CREATED) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Pickup can only be requested for newly created shipments",
    );
  }

  if (!shipment.recipientCityId || !shipment.recipientZoneId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Recipient city and zone are required before requesting pickup",
    );
  }

  const itemWeightKg =
    shipment.itemWeightKg ||
    Number(((shipment.order.totalWeight || 0) / 1000).toFixed(2));

  if (!itemWeightKg || itemWeightKg <= 0) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Shipment weight is required before requesting pickup",
    );
  }

  const pricePlan = await pathaoService.getPricePlan({
    storeId: shipment.storeId,
    courierId: shipment.courierId,
    apiBaseUrl: vendorCourier.courier.apiBaseUrl!,
    pathaoStoreId: vendorCourier.storeIdPathao!,
    itemType: shipment.itemType || 2,
    deliveryType: shipment.deliveryType || 48,
    itemWeightKg,
    recipientCityId: shipment.recipientCityId,
    recipientZoneId: shipment.recipientZoneId,
  });

  const courierResponse = await pathaoService.requestPickup({
    shipment,
    vendorCourier,
  });

  const updatedShipment = await prisma.$transaction(async (tx) => {
    const updated = await tx.shipment.update({
      where: { id: shipment.id },
      data: {
        status: ShipmentStatus.PICKUP_REQUESTED,
        trackingCode:
          courierResponse.tracking_id?.toString() ||
          shipment.trackingCode ||
          null,
        consignmentId:
          courierResponse.consignment_id?.toString() ||
          shipment.consignmentId ||
          null,
        merchantOrderId:
          courierResponse.merchant_order_id?.toString() ||
          shipment.merchantOrderId ||
          null,
        courierCharge:
          Number(pricePlan?.price || pricePlan?.final_price || shipment.courierCharge || 0) ||
          shipment.courierCharge,
      },
      include: {
        courier: true,
        order: true,
        store: true,
      },
    });

    await tx.shipmentStatusHistory.create({
      data: {
        shipmentId: shipment.id,
        status: ShipmentStatus.PICKUP_REQUESTED,
        message: "Pickup requested successfully on Pathao",
        rawPayload: courierResponse.raw ?? courierResponse,
      },
    });

    return updated;
  });

  return {
    shipment: updatedShipment,
    pricePlan,
    courierResponse,
  };
};

const trackShipment = async (trackingCode: string) => {
  const shipment = await prisma.shipment.findFirst({
    where: {
      OR: [{ trackingCode }, { consignmentId: trackingCode }],
    },
    include: {
      courier: true,
    },
  });

  if (!shipment) {
    throw new ApiError(httpStatus.NOT_FOUND, "Shipment not found");
  }

  let externalTracking: any = null;

  if (shipment?.courier?.code === "PATHAO" && shipment.storeId && shipment.courierId) {
    const vendorCourier = await prisma.vendorCourier.findUnique({
      where: {
        storeId_courierId: {
          storeId: shipment.storeId,
          courierId: shipment.courierId,
        },
      },
      include: {
        courier: true,
      },
    });

    if (vendorCourier?.courier.apiBaseUrl) {
      try {
        externalTracking = await pathaoService.trackOrder(
          shipment.consignmentId || shipment.trackingCode || trackingCode,
          shipment.storeId,
          shipment.courierId,
          vendorCourier.courier.apiBaseUrl,
        );
      } catch (error) {
        externalTracking = {
          warning: "External courier tracking fetch failed",
        };
      }
    }
  }

  return {
    shipment,
    externalTracking,
  };
};

const createPathaoStore = async (_userId: string, _payload: Record<string, unknown>) => {
  throw new ApiError(
    httpStatus.NOT_IMPLEMENTED,
    "Pathao store creation is not implemented yet",
  );
};

export const ShipmentService = {
  requestPickup,
  getShipmentById,
  getStoreShipments,
  trackShipment,
  createPathaoStore,
  getPathaoCities,
  getPathaoZones,
  getPathaoAreas,
  getPathaoPricePlan,
};