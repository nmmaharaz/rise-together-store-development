// src/audit/audit.types.ts

export const AUDIT_ACTIONS = {
  // Store
  STORE_CREATED:         "store.created",
  STORE_UPDATED:         "store.updated",
  STORE_DELETED:         "store.deleted",
  STORE_STATUS_CHANGED:  "store.status_changed",  // PENDING → APPROVED → SUSPENDED

  // Order — mirrors your OrderStatus enum exactly
  ORDER_PLACED:          "order.placed",
  ORDER_CANCELLED:       "order.cancelled",
  ORDER_REFUNDED:        "order.refunded",
  ORDER_STATUS_UPDATED:  "order.status_updated",

  // Product
  PRODUCT_CREATED:       "product.created",
  PRODUCT_UPDATED:       "product.updated",
  PRODUCT_DELETED:       "product.deleted",

  // Inventory — stock & price live on ProductVariant in your schema, NOT Product
  VARIANT_STOCK_UPDATED: "variant.stock_updated",
  VARIANT_PRICE_UPDATED: "variant.price_updated",
} as const;

export type AuditAction = typeof AUDIT_ACTIONS[keyof typeof AUDIT_ACTIONS];

// Shape of what you pass into saveAuditLog()
export type SaveAuditLogInput = {
  userId?:      string;
  userEmail?:   string;
  action:       AuditAction;
  resourceType: string;  // "store" | "order" | "product" | "variant"
  resourceId:   string;
  before?:      Record<string, any> | null;
  after?:       Record<string, any> | null;
  ipAddress?:   string;
  userAgent?:   string;
};

// Extracted from req by the controller — services never touch req directly
export type AuditContext = {
  userId:    string;
  userEmail: string;
  ipAddress: string;
  userAgent: string;
};