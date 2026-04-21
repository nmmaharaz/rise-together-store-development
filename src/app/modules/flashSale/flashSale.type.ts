export interface ICreateFlashSale {
  title: string;
  discountTag?: string;
  startDate: string;
  endDate: string;
}

export interface IAddFlashSaleProduct {
  flashSaleId: string;
  productId: string;
  variantId?: string;
  salePrice: number;
  oldPrice: number;
  stock: number;        
  soldCount?: number;   
  maxQuantityPerUser?: number; 
}