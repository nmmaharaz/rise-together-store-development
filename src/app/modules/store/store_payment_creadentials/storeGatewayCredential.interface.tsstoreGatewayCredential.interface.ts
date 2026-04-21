export interface IStoreGatewayCredentialCreate {
  storeId: string;
  paymentMethodId: string;
  credentials: Record<string, any>;
}

export interface IStoreGatewayCredentialUpdate {
  credentials: Record<string, any>;
}