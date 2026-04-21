// ============================================
// FILE: src/modules/analytics/analytics.types.ts
// PURPOSE: TypeScript interfaces for analytics data
// ============================================

// Date period types for filtering
export type Period = 'day' | 'month' | 'year';

// Query parameters that users can send
export interface AnalyticsQuery {
  
  period?: Period;
  year?: number;
  month?: number;
  startDate?: Date;
  endDate?: Date;
}

// Revenue analytics response
export interface RevenueAnalytics {
  
  totalRevenue: number;        // Total amount from all orders
  paidRevenue: number;          // Amount from paid orders only
  unpaidRevenue: number;        // Amount from unpaid orders
  averageOrderValue: number;    // Average order amount
  currency: string;             // Currency code (BDT)
}

// Monthly revenue breakdown
export interface MonthlyRevenue {
  id: string;
  month: string;                // Format: "2025-01"
  revenue: number;              // Total revenue for this month
  orderCount: number;           // Number of orders in this month
  averageOrderValue: number;    // Average order value for this month
}

// Order status breakdown
export interface OrderStatusBreakdown {
  status: string;               // PENDING, DELIVERED, etc.
  count: number;                // Number of orders with this status
  percentage: number;           // Percentage of total orders
  totalAmount: number;          // Total amount for this status
}

// Complete dashboard overview
export interface DashboardOverview {
  totalRevenue: number;         // Total paid revenue
  totalOrders: number;          // Total number of orders
  averageOrderValue: number;    // Average order value
  totalCustomers: number;       // Unique customers count
  revenueGrowth: number;        // % change from last month
  orderGrowth: number;          // % change from last month
  topSellingProduct: {
    name: string;
    totalSold: number;
  } | null;
  orderStatusBreakdown: OrderStatusBreakdown[];
}

// Export types (for Phase 3)
export interface ExportQuery {
  type: 'revenue' | 'orders' | 'products' | 'overview';
  format: 'csv' | 'pdf';
  startDate?: Date;
  endDate?: Date;
}

export interface ProductRevenue {
  productId: string;
  productName: string;
  brand: string;
  slug: string;
  image: string | null; // This "| null" fixes your previous error!
  totalRevenue: number;
  totalSold: number;
  orderCount: number;
}