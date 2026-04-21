// services/couriers/steadfast.service.ts

import {
  ICourierService,
  CourierPickupRequest,
  CourierPickupResponse,
  CourierTrackingParams,
} from "./base.courier";

const STEADFAST_BASE_URL = "https://portal.packzy.com/api/v1";

export class SteadFastService implements ICourierService {
  // ---------------------------------------------------
  // Request Pickup (Create Order)
  // ---------------------------------------------------
  async requestPickup({
    shipment,
    vendorCourier,
  }: CourierPickupRequest): Promise<CourierPickupResponse> {
    console.log(
      "SteadFastService.requestPickup() called for shipment:",
      shipment.id,
    );

    // Validate credentials
    if (!vendorCourier.apiKey || !vendorCourier.apiSecret) {
      throw new Error(
        "SteadFast API credentials missing. Please add Api-Key and Secret-Key in courier settings.",
      );
    }

    // Validate phone
    const formattedPhone = this.formatPhone(shipment.recipientPhone);

    // Build payload — matches SteadFast docs exactly
    const payload = {
      invoice: shipment.orderId, // must be unique
      recipient_name: shipment.recipientName,
      recipient_phone: formattedPhone,
      recipient_address: shipment.deliveryAddress, // max 250 chars
      cod_amount: Math.round(shipment.codAmount), // BDT, can't be < 0
      note: "Handle with care",
      item_description: shipment.order.items
        .map((item: any) => item.product.name)
        .join(", ")
        .substring(0, 255),
    };

    console.log("Calling SteadFast API:", `${STEADFAST_BASE_URL}/create_order`);
    console.log("Payload:", JSON.stringify(payload, null, 2));

    const response = await fetch(`${STEADFAST_BASE_URL}/create_order`, {
      method: "POST",
      headers: {
        "Api-Key": vendorCourier.apiKey,
        "Secret-Key": vendorCourier.apiSecret,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    console.log("SteadFast Response Status:", response.status);
    console.log("SteadFast Raw Response:", responseText);

    if (!response.ok) {
      const errorMessage = this.parseError(responseText);
      console.error("SteadFast API Error:", errorMessage);
      throw new Error(errorMessage);
    }

    const data = JSON.parse(responseText);

    // SteadFast returns: { status, message, consignment: { tracking_code, consignment_id, ... } }
    if (data.status !== 200 || !data.consignment) {
      throw new Error(data.message || "SteadFast order creation failed");
    }

    const consignment = data.consignment;
    console.log("SteadFast Success:", consignment);

    return {
      consignment_id: consignment.tracking_code, // use tracking_code as primary ID
      tracking_id: consignment.tracking_code,
      merchant_order_id: shipment.orderId,
      status: consignment.status || "in_review",
      estimated_delivery_date: new Date(
        Date.now() + 4 * 24 * 60 * 60 * 1000,
      ).toISOString(),
      raw: consignment,
    };
  }

  // ---------------------------------------------------
  // Get Tracking Status (by tracking code)
  // ---------------------------------------------------
  async getTrackingStatus({
    trackingCode,
  }: CourierTrackingParams): Promise<any> {
    console.log("SteadFastService.getTrackingStatus() for:", trackingCode);

    // SteadFast tracking is public — no auth needed
    const apiUrl = `${STEADFAST_BASE_URL}/status_by_trackingcode/${trackingCode}`;
    console.log("Calling SteadFast tracking API:", apiUrl);

    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const responseText = await response.text();
    console.log("SteadFast Tracking Response:", response.status, responseText);

    if (!response.ok) {
      throw new Error(
        `SteadFast tracking error: ${this.parseError(responseText)}`,
      );
    }

    const data = JSON.parse(responseText);

    // Response: { status: 200, delivery_status: "in_review" }
    return {
      trackingCode,
      status: data.delivery_status,
      raw: data,
    };
  }

  // ---------------------------------------------------
  // Check Balance (bonus utility)
  // ---------------------------------------------------
  async getBalance(apiKey: string, secretKey: string): Promise<any> {
    const response = await fetch(`${STEADFAST_BASE_URL}/get_balance`, {
      method: "GET",
      headers: {
        "Api-Key": apiKey,
        "Secret-Key": secretKey,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch SteadFast balance");
    }

    return response.json();
  }

  // ---------------------------------------------------
  // Private Helpers
  // ---------------------------------------------------

  /**
   * Format phone to BD local format: 01XXXXXXXXX (11 digits)
   * SteadFast docs require exactly 11 digits
   */
  private formatPhone(rawPhone: string): string {
    let phone = rawPhone.trim().replace(/[\s\-\(\)]/g, "");

    if (phone.startsWith("+880")) {
      phone = "0" + phone.slice(4);
    } else if (phone.startsWith("880") && phone.length === 13) {
      phone = "0" + phone.slice(3);
    }

    if (!phone.match(/^01[3-9]\d{8}$/)) {
      throw new Error(
        `Invalid phone format: "${rawPhone}". Must be 11 digits starting with 01 (e.g., 01712345678). Got: "${phone}"`,
      );
    }

    console.log(`Phone formatted: ${rawPhone} -> ${phone}`);
    return phone;
  }

  /**
   * Parse SteadFast error response into readable string
   */
  private parseError(responseText: string): string {
    try {
      const errorData = JSON.parse(responseText);
      if (errorData.errors) {
        return Object.entries(errorData.errors)
          .map(
            ([field, messages]) =>
              `${field}: ${(messages as string[]).join(", ")}`,
          )
          .join("; ");
      }
      return errorData.message || JSON.stringify(errorData);
    } catch {
      return responseText || "SteadFast API request failed";
    }
  }
}

export const steadFastService = new SteadFastService();
