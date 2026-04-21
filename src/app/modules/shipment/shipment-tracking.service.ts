import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";
import httpStatus from "http-status";

const maskPhone = (phone?: string | null) => {
  if (!phone) return null;
  if (phone.length < 7) return phone;
  return phone.replace(/(\d{3})\d+(\d{3})/, "$1****$2");
};

const trackShipment = async (trackingCode: string) => {
  if (!trackingCode?.trim()) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Tracking code is required");
  }

  const shipment = await prisma.shipment.findUnique({
    where: { trackingCode: trackingCode.trim() },
    include: {
      order: {
        select: {
          id: true,
          totalAmount: true,
          status: true,
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      },
      courier: {
        select: {
          name: true,
          code: true,
        },
      },
      store: {
        select: {
          name: true,
        },
      },
      statusHistory: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!shipment) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Shipment not found. Please check your tracking code.",
    );
  }

  return {
    trackingCode: shipment.trackingCode,
    status: shipment.status,
    courier: shipment.courier.name,
    order: {
      id: shipment.order.id,
      totalAmount: shipment.order.totalAmount,
      itemCount: shipment.order.items.length,
    },
    delivery: {
      recipientName: shipment.recipientName,
      recipientPhone: maskPhone(shipment.recipientPhone),
      deliveryAddress: shipment.deliveryAddress,
      codAmount: shipment.codAmount,
    },
    store: {
      name: shipment.store.name,
    },
    createdAt: shipment.createdAt,
    pickedAt: shipment.pickedAt,
    deliveredAt: shipment.deliveredAt,
    statusHistory: shipment.statusHistory.map((h) => ({
      status: h.status,
      message: h.message,
      timestamp: h.createdAt,
    })),
  };
};

export const ShipmentTrackingService = {
  trackShipment,
};