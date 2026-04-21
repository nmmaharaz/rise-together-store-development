// base.courier.ts
// base.courier.ts
export interface CourierPickupRequest {
  shipment: any;
  vendorCourier: any;
  accessToken?: string;
}

export interface CourierPickupResponse {
  consignment_id: string;
  tracking_id?: string;
  merchant_order_id: string;
  status: string;
  estimated_delivery_date?: string;
  raw: any;
}

export interface CourierTrackingParams {
  trackingCode: string;
  storeId?: string;
  courierId?: string;
  apiBaseUrl?: string;
  accessToken?: string;
}

export interface ICourierService {
  requestPickup(req: CourierPickupRequest): Promise<CourierPickupResponse>;
  getTrackingStatus?(params: CourierTrackingParams): Promise<any>; 
}
// export interface CourierTrackingParams {
//   trackingCode: string;
//   storeId: string;
//   courierId: string;
//   apiBaseUrl: string;
// }
