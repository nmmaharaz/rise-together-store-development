// ============================================
// FILE: src/modules/analytics/analytics.export.ts
// PURPOSE: Export analytics data (Functional style)
// ============================================

import { Parser } from 'json2csv';
import { Response } from 'express';
import * as AnalyticsService from './analytics.service';

// ==========================================
// CSV EXPORTS
// ==========================================

export const exportRevenueCSV = async (storeId: string, res: Response) => {
  const monthlyRevenue = await AnalyticsService.getMonthlyRevenue(storeId);

  const fields = [
    { label: 'Month', value: 'month' },
    { label: 'Revenue', value: 'revenue' },
    { label: 'Order Count', value: 'orderCount' },
    { label: 'Average Order Value', value: 'averageOrderValue' },
  ];

  const parser = new Parser({ fields });
  const csv = parser.parse(monthlyRevenue);

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="revenue-report-${Date.now()}.csv"`);

  return res.send(csv);
};

export const exportProductsCSV = async (storeId: string, res: Response) => {
  const [topSellers, topRevenue] = await Promise.all([
    AnalyticsService.getTopSellingProducts(storeId, 50),
    AnalyticsService.getTopRevenueProducts(storeId, 50),
  ]);

  const productsMap = new Map();

  topSellers.forEach((p) => {
    productsMap.set(p.productId, {
      productName: p.productName,
      brand: p.brand || 'N/A',
      totalSold: p.totalSold,
      orderCount: p.orderCount,
      totalRevenue: 0,
      averagePrice: 0,
    });
  });

  topRevenue.forEach((p) => {
    if (productsMap.has(p.productId)) {
      const existing = productsMap.get(p.productId);
      existing.totalRevenue = p.totalRevenue;
      existing.averagePrice = p.averagePrice;
    } else {
      productsMap.set(p.productId, {
        productName: p.productName,
        brand: p.brand || 'N/A',
        totalSold: p.totalSold,
        orderCount: p.orderCount,
        totalRevenue: p.totalRevenue,
        averagePrice: p.averagePrice,
      });
    }
  });

  const productsData = Array.from(productsMap.values());

  const fields = [
    { label: 'Product Name', value: 'productName' },
    { label: 'Brand', value: 'brand' },
    { label: 'Total Sold', value: 'totalSold' },
    { label: 'Order Count', value: 'orderCount' },
    { label: 'Total Revenue', value: 'totalRevenue' },
    { label: 'Average Price', value: 'averagePrice' },
  ];

  const parser = new Parser({ fields });
  const csv = parser.parse(productsData);

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="products-report-${Date.now()}.csv"`);

  return res.send(csv);
};

export const exportCustomersCSV = async (storeId: string, res: Response) => {
  const topCustomers = await AnalyticsService.getTopCustomers(storeId, 100);

  const fields = [
    { label: 'Name', value: 'name' },
    { label: 'Email', value: 'email' },
    { label: 'Total Spent', value: 'totalSpent' },
    { label: 'Order Count', value: 'orderCount' },
    { label: 'Average Order Value', value: 'averageOrderValue' },
    { label: 'Last Order Date', value: 'lastOrderDate' },
  ];

  const parser = new Parser({ fields });
  const csv = parser.parse(topCustomers);

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="customers-report-${Date.now()}.csv"`);

  return res.send(csv);
};

export const exportOverviewCSV = async (storeId: string, res: Response) => {
  const overview = await AnalyticsService.getDashboardOverview(storeId);

  const overviewData = [
    { metric: 'Total Revenue', value: overview.totalRevenue },
    { metric: 'Total Orders', value: overview.totalOrders },
    { metric: 'Average Order Value', value: overview.averageOrderValue },
    { metric: 'Total Customers', value: overview.totalCustomers },
    { metric: 'Revenue Growth (%)', value: overview.revenueGrowth },
    { metric: 'Order Growth (%)', value: overview.orderGrowth },
  ];

  const fields = [
    { label: 'Metric', value: 'metric' },
    { label: 'Value', value: 'value' },
  ];

  const parser = new Parser({ fields });
  const csv = parser.parse(overviewData);

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="overview-report-${Date.now()}.csv"`);

  return res.send(csv);
};