import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";
import httpStatus from "http-status";
import { ShipmentStatus, OrderStatus, PaymentStatus } from "@prisma/client";

const PATHAO_STATUS_MAP: Record<string, ShipmentStatus> = {
  pending: ShipmentStatus.PICKUP_REQUESTED,
  pickup_requested: ShipmentStatus.PICKUP_REQUESTED,
  picked_up: ShipmentStatus.PICKED,
  in_transit: ShipmentStatus.IN_TRANSIT,
  reached_at_destination: ShipmentStatus.OUT_FOR_DELIVERY,
  delivered: ShipmentStatus.DELIVERED,
  returned: ShipmentStatus.RETURNED,
  cancelled: ShipmentStatus.CANCELLED,
};

const REDX_STATUS_MAP: Record<string, ShipmentStatus> = {
  pending: ShipmentStatus.PICKUP_REQUESTED,
  picked: ShipmentStatus.PICKED,
  in_transit: ShipmentStatus.IN_TRANSIT,
  delivered: ShipmentStatus.DELIVERED,
  returned: ShipmentStatus.RETURNED,
  cancelled: ShipmentStatus.CANCELLED,
};

const allowedTransitions: Record<ShipmentStatus, ShipmentStatus[]> = {
  CREATED: [
    ShipmentStatus.PICKUP_REQUESTED,
    ShipmentStatus.FAILED,
    ShipmentStatus.CANCELLED,
  ],
  PICKUP_REQUESTED: [
    ShipmentStatus.PICKED,
    ShipmentStatus.FAILED,
    ShipmentStatus.CANCELLED,
  ],
  PICKED: [ShipmentStatus.IN_TRANSIT, ShipmentStatus.RETURNED],
  IN_TRANSIT: [ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.RETURNED],
  OUT_FOR_DELIVERY: [
    ShipmentStatus.DELIVERED,
    ShipmentStatus.RETURNED,
    ShipmentStatus.FAILED,
  ],
  DELIVERED: [],
  FAILED: [],
  RETURNED: [],
  CANCELLED: [],
};

const normalizeStatusKey = (value?: string) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

const extractCourierCost = (payload?: any): number | null => {
  const raw =
    payload?.delivery_fee ??
    payload?.charge ??
    payload?.courier_fee ??
    payload?.courierCharge ??
    payload?.amount ??
    null;

  if (raw === null || raw === undefined) return null;

  const num = Number(raw);
  return Number.isNaN(num) ? null : num;
};

const handlePathaoWebhook = async (payload: any) => {
  console.log("Pathao Webhook Received:", JSON.stringify(payload, null, 2));

  const { consignment_id, order_status } = payload;

  if (!consignment_id) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Missing consignment_id in webhook payload"
    );
  }

  const shipment = await prisma.shipment.findUnique({
    where: { consignmentId: String(consignment_id) },
    include: {
      courier: true,
      order: true,
    },
  });

  if (!shipment) {
    throw new ApiError(httpStatus.NOT_FOUND, "Shipment not found");
  }

  const normalized = normalizeStatusKey(order_status);
  const newStatus = PATHAO_STATUS_MAP[normalized] || shipment.status;

  await updateShipmentStatus(
    shipment.id,
    newStatus,
    `Pathao webhook: ${order_status}`,
    payload
  );

  return { success: true, message: "Webhook processed successfully" };
};

const handleRedXWebhook = async (payload: any) => {
  console.log("RedX Webhook Received:", JSON.stringify(payload, null, 2));

  const { tracking_id, status, parcel_id } = payload;

  if (!tracking_id && !parcel_id) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Missing tracking_id/parcel_id in webhook payload"
    );
  }

  const trackingCode = tracking_id || parcel_id;

  const shipment = await prisma.shipment.findUnique({
    where: { trackingCode: String(trackingCode) },
    include: {
      courier: true,
      order: true,
    },
  });

  if (!shipment) {
    throw new ApiError(httpStatus.NOT_FOUND, "Shipment not found");
  }

  const normalized = normalizeStatusKey(status);
  const newStatus = REDX_STATUS_MAP[normalized] || shipment.status;

  await updateShipmentStatus(
    shipment.id,
    newStatus,
    `RedX webhook: ${status}`,
    payload
  );

  return { success: true, message: "Webhook processed successfully" };
};

const updateShipmentStatus = async (
  shipmentId: string,
  newStatus: ShipmentStatus,
  message: string,
  rawPayload?: any
) => {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    include: { order: true },
  });

  if (!shipment) {
    throw new ApiError(httpStatus.NOT_FOUND, "Shipment not found");
  }

  if (shipment.status === newStatus) {
    return shipment;
  }

  const allowed = allowedTransitions[shipment.status] || [];
  if (!allowed.includes(newStatus)) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Invalid shipment status transition: ${shipment.status} -> ${newStatus}`
    );
  }

  return prisma.$transaction(async (tx) => {
    const actualCourierCost = extractCourierCost(rawPayload);

    const updated = await tx.shipment.update({
      where: { id: shipmentId },
      data: {
        status: newStatus,
        ...(newStatus !== ShipmentStatus.CREATED ? { isLocked: true } : {}),
        ...(actualCourierCost !== null
          ? {
              courierCharge: actualCourierCost,
              platformFee:
                shipment.order?.deliveryCharge != null
                  ? Number(shipment.order.deliveryCharge) - actualCourierCost
                  : null,
            }
          : {}),
        ...(newStatus === ShipmentStatus.DELIVERED
          ? { deliveredAt: new Date() }
          : {}),
        ...(newStatus === ShipmentStatus.PICKED
          ? { pickedAt: new Date() }
          : {}),
      },
      include: {
        order: true,
        courier: true,
        store: true,
      },
    });

    await tx.shipmentStatusHistory.create({
      data: {
        shipmentId,
        status: newStatus,
        message,
        rawPayload: rawPayload || {},
      },
    });

    if (newStatus === ShipmentStatus.DELIVERED && shipment.codAmount > 0) {
      const existingSettlement = await tx.codSettlement.findUnique({
        where: { shipmentId },
      });

      if (!existingSettlement) {
        const courierCharge = updated.courierCharge || 0;
        const platformFee = updated.platformFee || 0;
        const vendorPayable = shipment.codAmount - courierCharge - platformFee;

        await tx.codSettlement.create({
          data: {
            shipmentId,
            codCollected: shipment.codAmount,
            courierCharge,
            platformFee,
            vendorPayable,
            isSettled: false,
          },
        });
      }
    }

    if (newStatus === ShipmentStatus.DELIVERED) {
      await tx.order.update({
        where: { id: shipment.orderId },
        data: {
          status: OrderStatus.DELIVERED,
          paymentStatus:
            shipment.codAmount > 0
              ? PaymentStatus.PAID
              : shipment.order.paymentStatus,
        },
      });
    } else if (
      newStatus === ShipmentStatus.IN_TRANSIT ||
      newStatus === ShipmentStatus.OUT_FOR_DELIVERY
    ) {
      await tx.order.update({
        where: { id: shipment.orderId },
        data: { status: OrderStatus.SHIPPED },
      });
    } else if (newStatus === ShipmentStatus.RETURNED) {
      await tx.order.update({
        where: { id: shipment.orderId },
        data: { status: OrderStatus.RETURNED },
      });
    } else if (
      newStatus === ShipmentStatus.FAILED ||
      newStatus === ShipmentStatus.CANCELLED
    ) {
      await tx.order.update({
        where: { id: shipment.orderId },
        data: { status: OrderStatus.CANCELLED },
      });
    }

    return updated;
  });
};

const manualStatusUpdate = async (
  shipmentId: string,
  storeId: string,
  newStatus: ShipmentStatus,
  notes?: string
) => {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    include: { order: true, courier: true },
  });

  if (!shipment) {
    throw new ApiError(httpStatus.NOT_FOUND, "Shipment not found");
  }

  if (shipment.storeId !== storeId) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied");
  }

  const allowedStatusesWhenLocked: ShipmentStatus[] = [
    ShipmentStatus.FAILED,
    ShipmentStatus.RETURNED,
  ];

  if (shipment.isLocked && !allowedStatusesWhenLocked.includes(newStatus)) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Locked shipment cannot be manually updated to this status"
    );
  }

  return updateShipmentStatus(
    shipmentId,
    newStatus,
    `Manual update by vendor${notes ? ": " + notes : ""}`,
    { manual: true, notes }
  );
};

export const ShipmentWebhookService = {
  handlePathaoWebhook,
  handleRedXWebhook,
  updateShipmentStatus,
  manualStatusUpdate,
};