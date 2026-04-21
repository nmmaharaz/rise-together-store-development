import {
  ICourierService,
  CourierPickupRequest,
  CourierPickupResponse,
  CourierTrackingParams,
} from "./base.courier";
import { PathaoTokenService } from "../pathao-token.service";
import ApiError from "../../../../utils/apiErrors";
import httpStatus from "http-status";

export class PathaoService implements ICourierService {
  private async getAuthHeaders(storeId: string, courierId: string) {
    const accessToken = await PathaoTokenService.getValidPathaoToken(
      storeId,
      courierId,
    );

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    };
  }

  async getCities(storeId: string, courierId: string, apiBaseUrl: string) {
    const headers = await this.getAuthHeaders(storeId, courierId);

    const response = await fetch(`${apiBaseUrl}/aladdin/api/v1/city-list`, {
      method: "GET",
      headers,
    });

    const responseText = await response.text();

    if (!response.ok) {
      throw new ApiError(
        httpStatus.BAD_GATEWAY,
        `Failed to fetch Pathao cities: ${this.parsePathaoError(responseText)}`,
      );
    }

    const data = JSON.parse(responseText);
    return data.data || data;
  }

  async getZones(
    cityId: number,
    storeId: string,
    courierId: string,
    apiBaseUrl: string,
  ) {
    const headers = await this.getAuthHeaders(storeId, courierId);

    const response = await fetch(
      `${apiBaseUrl}/aladdin/api/v1/cities/${cityId}/zone-list`,
      {
        method: "GET",
        headers,
      },
    );

    const responseText = await response.text();

    if (!response.ok) {
      throw new ApiError(
        httpStatus.BAD_GATEWAY,
        `Failed to fetch Pathao zones: ${this.parsePathaoError(responseText)}`,
      );
    }

    const data = JSON.parse(responseText);
    return data.data || data;
  }

  async getAreas(
    zoneId: number,
    storeId: string,
    courierId: string,
    apiBaseUrl: string,
  ) {
    const headers = await this.getAuthHeaders(storeId, courierId);

    const response = await fetch(
      `${apiBaseUrl}/aladdin/api/v1/zones/${zoneId}/area-list`,
      {
        method: "GET",
        headers,
      },
    );

    const responseText = await response.text();

    if (!response.ok) {
      throw new ApiError(
        httpStatus.BAD_GATEWAY,
        `Failed to fetch Pathao areas: ${this.parsePathaoError(responseText)}`,
      );
    }

    const data = JSON.parse(responseText);
    return data.data || data;
  }

  async getPricePlan(params: {
    storeId: string;
    courierId: string;
    apiBaseUrl: string;
    pathaoStoreId: string;
    itemType: number;
    deliveryType: number;
    itemWeightKg: number;
    recipientCityId: number;
    recipientZoneId: number;
  }) {
    const headers = await this.getAuthHeaders(params.storeId, params.courierId);

    const response = await fetch(
      `${params.apiBaseUrl}/aladdin/api/v1/merchant/price-plan`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          store_id: Number(params.pathaoStoreId),
          item_type: params.itemType,
          delivery_type: params.deliveryType,
          item_weight: params.itemWeightKg,
          recipient_city: params.recipientCityId,
          recipient_zone: params.recipientZoneId,
        }),
      },
    );

    const responseText = await response.text();

    if (!response.ok) {
      throw new ApiError(
        httpStatus.BAD_GATEWAY,
        `Failed to fetch Pathao price plan: ${this.parsePathaoError(responseText)}`,
      );
    }

    const data = JSON.parse(responseText);
    return data.data || data;
  }

  async createOrder(params: {
    storeId: string;
    courierId: string;
    apiBaseUrl: string;
    payload: Record<string, unknown>;
  }) {
    const headers = await this.getAuthHeaders(params.storeId, params.courierId);

    const response = await fetch(`${params.apiBaseUrl}/aladdin/api/v1/orders`, {
      method: "POST",
      headers,
      body: JSON.stringify(params.payload),
    });

    const responseText = await response.text();

    if (!response.ok) {
      throw new ApiError(
        httpStatus.BAD_GATEWAY,
        `Failed to create Pathao order: ${this.parsePathaoError(responseText)}`,
      );
    }

    const data = JSON.parse(responseText);
    return data.data || data;
  }

  async requestPickup({
    shipment,
    vendorCourier,
  }: CourierPickupRequest): Promise<CourierPickupResponse> {
    if (!vendorCourier.storeIdPathao) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Pathao store ID is not configured",
      );
    }

    if (!shipment.recipientCityId || !shipment.recipientZoneId) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Shipment recipient city and zone are required for Pathao",
      );
    }

    const pathaoStoreId = Number(vendorCourier.storeIdPathao);

    if (Number.isNaN(pathaoStoreId) || pathaoStoreId <= 0) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Invalid Pathao store ID");
    }

    const formattedPhone = this.formatPhone(shipment.recipientPhone);

    const itemQuantity = shipment.order.items.reduce(
      (total: number, item: any) => total + item.quantity,
      0,
    );

    const itemWeightKg =
      shipment.itemWeightKg && shipment.itemWeightKg > 0
        ? shipment.itemWeightKg
        : Number(((shipment.order.totalWeight || 0) / 1000).toFixed(2));

    if (!itemWeightKg || itemWeightKg <= 0) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Shipment weight is required for Pathao",
      );
    }

    const deliveryType = shipment.deliveryType || 48;
    const itemType = shipment.itemType || 2;
    const codAmount = Math.round(shipment.codAmount || 0);

    const payload = {
      store_id: pathaoStoreId,
      merchant_order_id: shipment.merchantOrderId || shipment.orderId,
      recipient_name: shipment.recipientName,
      recipient_phone: formattedPhone,
      recipient_address: shipment.deliveryAddress,
      recipient_city: shipment.recipientCityId,
      recipient_zone: shipment.recipientZoneId,
      recipient_area: shipment.recipientAreaId || undefined,
      delivery_type: deliveryType,
      item_type: itemType,
      item_weight: itemWeightKg,
      item_quantity: itemQuantity,
      amount_to_collect: codAmount,
      item_description: shipment.order.items
        .map((item: any) => item.product.name)
        .join(", ")
        .substring(0, 255),
    };

    const result = await this.createOrder({
      storeId: shipment.storeId,
      courierId: shipment.courierId,
      apiBaseUrl: shipment.courier.apiBaseUrl!,
      payload,
    });

    return {
      consignment_id: result.consignment_id,
      tracking_id: result.consignment_id,
      merchant_order_id: String(payload.merchant_order_id),
      status: result.order_status || "Pending",
      estimated_delivery_date: new Date(
        Date.now() + 3 * 24 * 60 * 60 * 1000,
      ).toISOString(),
      raw: result,
    };
  }

  async getTrackingStatus({
    trackingCode,
    storeId,
    courierId,
    apiBaseUrl,
  }: CourierTrackingParams): Promise<any> {
    if (!storeId || !courierId || !apiBaseUrl) {
      throw new Error(
        "PathaoService.getTrackingStatus requires storeId, courierId, and apiBaseUrl",
      );
    }

    const headers = await this.getAuthHeaders(storeId, courierId);

    const response = await fetch(
      `${apiBaseUrl}/aladdin/api/v1/orders/${trackingCode}/info`,
      {
        method: "GET",
        headers,
      },
    );

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(`Pathao tracking error: ${this.parsePathaoError(responseText)}`);
    }

    const data = JSON.parse(responseText);
    return data.data || data;
  }

  async trackOrder(
    consignmentId: string,
    storeId: string,
    courierId: string,
    apiBaseUrl: string,
  ) {
    return this.getTrackingStatus({
      trackingCode: consignmentId,
      storeId,
      courierId,
      apiBaseUrl,
    });
  }

  async cancelOrder(
    consignmentId: string,
    storeId: string,
    courierId: string,
    apiBaseUrl: string,
  ): Promise<any> {
    const headers = await this.getAuthHeaders(storeId, courierId);

    const response = await fetch(
      `${apiBaseUrl}/aladdin/api/v1/orders/${consignmentId}/cancel`,
      {
        method: "POST",
        headers,
      },
    );

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(`Pathao cancel error: ${this.parsePathaoError(responseText)}`);
    }

    return JSON.parse(responseText);
  }

  private formatPhone(rawPhone: string): string {
    let phone = rawPhone.trim().replace(/[\s\-\(\)]/g, "");

    if (phone.startsWith("+880")) {
      phone = "0" + phone.slice(4);
    } else if (phone.startsWith("880") && phone.length === 13) {
      phone = "0" + phone.slice(3);
    }

    if (!phone.match(/^01[3-9]\d{8}$/)) {
      throw new Error(
        `Invalid phone format: "${rawPhone}". Must be 11 digits starting with 01`,
      );
    }

    return phone;
  }

  private parsePathaoError(responseText: string): string {
    try {
      const errorData = JSON.parse(responseText);

      if (errorData.errors) {
        const errorDetails = Object.entries(errorData.errors)
          .map(([field, messages]) => `${field}: ${(messages as string[]).join(", ")}`)
          .join("; ");

        return `${errorData.message} - ${errorDetails}`;
      }

      return errorData.message || JSON.stringify(errorData);
    } catch {
      return responseText || "Pathao API request failed";
    }
  }
}

export const pathaoService = new PathaoService();