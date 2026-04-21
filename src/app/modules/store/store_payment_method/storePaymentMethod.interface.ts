export interface IStorePaymentMethodCreate {
  storeId: string;
  paymentMethodId: string;
  useOwnGateway?: boolean; 
}

export interface IStorePaymentMethodToggle {
  isEnabled: boolean;
  useOwnGateway?: boolean; 
}