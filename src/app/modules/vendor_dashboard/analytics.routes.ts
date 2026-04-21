// ============================================
// FILE: src/modules/analytics/analytics.routes.ts
// PURPOSE: Analytics route definitions (Functional style)
// ============================================

import { Router } from 'express';
import * as analyticsController from './analytics.controller';
import * as lowStockController from './analytics.lowStockController';
import { authenticate, authorize } from '../../middlewares/auth';
import { 
       validateRevenue,
       validateOrders,
       validateOverview,
       validateTopProducts,
       validateLowStock,
       validateExport,
       validateEmailBody,
       validateThresholdBody,
       validateStoreIdParam } from './analytics.validation';
import { getDailyRevenueController } from './analytics.controller';

const router = Router();


// ==========================================
// CATEGORY ANALYTICS
// ==========================================

router.get('/vendor/:storeId/analytics/categories', analyticsController.getCategoryPerformance);


// ==========================================
// APPLY AUTHENTICATION & AUTHORIZATION
// ==========================================

// ✅ All routes require authentication
router.use(authenticate); //vendor get access to dashboard, but only for their store analytics


// ✅ All routes require store ownership
router.use('/vendor/:storeId', validateStoreIdParam,);
router.use(authorize("VENDOR_DASHBOARD_ACCESS"));
// router.use('/vendor/:storeId/analytics', checkStoreOwnership);

// storewise store data (aykhane id ta holo store id) )
router.get('/vendor/:id', analyticsController.getStoreById); 

// ==========================================
// REVENUE & ORDERS
// ==========================================
router.get('/vendor/:storeId/analytics/daily-revenue', getDailyRevenueController);
router.get('/vendor/:storeId/analytics/revenue', validateRevenue, analyticsController.getRevenue);
router.get('/vendor/:storeId/analytics/orders', validateOrders, analyticsController.getOrders);
router.get('/vendor/:storeId/analytics/overview', validateOverview, analyticsController.getOverview);

// ==========================================
// PRODUCT ANALYTICS
// ==========================================

router.get('/vendor/:storeId/analytics/products/top-sellers', validateTopProducts, analyticsController.getTopSellers);
router.get('/vendor/:storeId/analytics/products/top-revenue', analyticsController.getTopRevenue);
router.get('/vendor/:storeId/analytics/products/low-stock', validateLowStock,  analyticsController.getLowStock);


// ==========================================
// CUSTOMER ANALYTICS 
// ==========================================

router.get('/vendor/:storeId/analytics/customers/top', analyticsController.getTopCustomers);
router.get('/vendor/:storeId/analytics/customers/retention', analyticsController.getCustomerRetention);
router.get('/vendor/:storeId/analytics/customers/lifetime-value', analyticsController.getCustomerLifetimeValue);
router.get('/vendor/:storeId/analytics/customers/repeat-rate', analyticsController.getRepeatPurchaseRate);

// ==========================================
// EXPORT ENDPOINTS 
// ==========================================

router.get('/vendor/:storeId/analytics/export/revenue', validateExport, analyticsController.exportRevenue);
router.get('/vendor/:storeId/analytics/export/products', analyticsController.exportProducts);
router.get('/vendor/:storeId/analytics/export/customers', analyticsController.exportCustomers);
router.get('/vendor/:storeId/analytics/export/overview', analyticsController.exportOverview);


router.post('/vendor/:storeId/analytics/email-reports/enable',  validateEmailBody, analyticsController.enableEmailReports);
router.post('/vendor/:storeId/analytics/email-reports/disable', analyticsController.disableEmailReports);
router.post('/vendor/:storeId/analytics/email-reports/test', analyticsController.sendTestReport);
router.get('/vendor/:storeId/analytics/email-reports/settings', analyticsController.getEmailReportSettings);
router.get('/vendor/:storeId/analytics/email-reports/history', analyticsController.getEmailReportHistory);

// ==========================================
// LOW STOCK ALERTS 
// ==========================================

router.get('/vendor/:storeId/analytics/low-stock-alerts/settings',  lowStockController.getLowStockAlertSettings);
router.post('/vendor/:storeId/analytics/low-stock-alerts/enable',  lowStockController.enableLowStockAlerts);
router.post('/vendor/:storeId/analytics/low-stock-alerts/disable',  lowStockController.disableLowStockAlerts);
router.put('/vendor/:storeId/analytics/low-stock-alerts/threshold', validateThresholdBody, lowStockController.updateLowStockThreshold);
router.post('/vendor/:storeId/analytics/low-stock-alerts/test',  lowStockController.sendTestLowStockAlert);
router.get('/vendor/:storeId/analytics/low-stock-alerts/history',  lowStockController.getLowStockAlertHistory);


export default router;
