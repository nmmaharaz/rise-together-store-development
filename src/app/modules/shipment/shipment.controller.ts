import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import { ShipmentService } from "./shipment.service";
import { getParamId } from "../../../utils/getParamId";
import getVendorStoreId from "../../helpers/getVendorStoreId";
import { PathaoTokenService } from "./pathao-token.service";

const requestPickup = catchAsync(async (req: Request, res: Response) => {
  const shipmentId = getParamId(req.params.shipmentId);
  const userId = req.user?.userId as string;

  const result = await ShipmentService.requestPickup(shipmentId, userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Pickup requested successfully",
    data: result,
  });
});

const getShipment = catchAsync(async (req: Request, res: Response) => {
  const shipmentId = req.params.shipmentId as string;
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);
  const result = await ShipmentService.getShipmentById(shipmentId, storeId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Shipment fetched successfully",
    data: result,
  });
});

const getStoreShipments = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId as string;

  const result = await ShipmentService.getStoreShipments(userId, req.query);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Shipments fetched successfully",
    data: result,
  });
});

const trackShipment = catchAsync(async (req: Request, res: Response) => {
  const trackingCode = req.params.trackingCode;

  const result = await ShipmentService.trackShipment(trackingCode as string);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Shipment tracking fetched successfully",
    data: result,
  });
});

const createPathaoStore = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const storeId = await getVendorStoreId(userId!);
  const courierId = req.body.courierId as string;

  console.log("zz", storeId, courierId);

  try {
    // Get access token
    const accessToken = await PathaoTokenService.getValidPathaoToken(
      storeId,
      courierId,
    );

    console.log(" Got access token", accessToken);

    // Create store in Pathao sandbox
    const response = await fetch(
      "https://courier-api-sandbox.pathao.com/aladdin/api/v1/stores",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: "ziam's store",
          contact_name: "Test Merchant",
          contact_number: "01712345678",
          secondary_contact: "01812345678",
          address:
            "House 123, Road 4, Sector 10, Uttara, Dhaka-1230, Bangladesh",
          city_id: 1, // Dhaka
          zone_id: 1,
          area_id: 1,
        }),
      },
    );

    const responseText = await response.text();
    console.log(" Pathao Response Status:", response.status);
    console.log(" Pathao Response:", responseText);

    const data = JSON.parse(responseText);

    sendResponse(res, {
      statusCode: response.ok ? httpStatus.CREATED : httpStatus.BAD_REQUEST,
      success: response.ok,
      message: response.ok
        ? "Store created successfully"
        : "Failed to create store",
      data: data,
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: httpStatus.INTERNAL_SERVER_ERROR,
      success: false,
      message: error.message,
      data: null,
    });
  }
});

const getPathaoCities = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId as string;
  const result = await ShipmentService.getPathaoCities(userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Pathao cities fetched successfully",
    data: result,
  });
});

const getPathaoZones = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId as string;
  const cityId = Number(req.params.cityId);

  const result = await ShipmentService.getPathaoZones(userId, cityId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Pathao zones fetched successfully",
    data: result,
  });
});

const getPathaoAreas = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId as string;
  const zoneId = Number(req.params.zoneId);

  const result = await ShipmentService.getPathaoAreas(userId, zoneId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Pathao areas fetched successfully",
    data: result,
  });
});

const getPathaoPricePlan = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId as string;

  const result = await ShipmentService.getPathaoPricePlan(userId, {
    shipmentId: req.body.shipmentId,
    itemType: req.body.itemType,
    deliveryType: req.body.deliveryType,
    itemWeightKg: req.body.itemWeightKg,
    recipientCityId: req.body.recipientCityId,
    recipientZoneId: req.body.recipientZoneId,
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Pathao price plan fetched successfully",
    data: result,
  });
});

export const ShipmentController = {
  requestPickup,
  getShipment,
  getStoreShipments,
  trackShipment,
  createPathaoStore,
  getPathaoCities,
  getPathaoZones,
  getPathaoAreas,
  getPathaoPricePlan,
};