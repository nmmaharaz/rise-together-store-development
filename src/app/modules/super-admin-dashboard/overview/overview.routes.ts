import { Router } from 'express';
import * as overviewController from './overview.controller';
import { validateOverviewRequest, validateLimitQuery } from './overview.validation';
import { authenticate, authorize } from '../../../middlewares/auth';

const router = Router();
router.use(authenticate, authorize("DASHBOARD_ACCESS"));

router.get('/overview', validateOverviewRequest, overviewController.getOverview);
router.get('/overview/main-metrics', validateOverviewRequest, overviewController.getMainMetrics);
router.get('/overview/revenue', validateOverviewRequest, overviewController.getRevenueBreakdown);
router.get('/overview/stores', validateOverviewRequest, overviewController.getStoreStats);
router.get('/overview/pending-stores', validateLimitQuery, overviewController.getPendingStores);
router.get('/overview/subscriptions', validateOverviewRequest, overviewController.getSubscriptionStats);
router.get('/overview/recent-payments', validateLimitQuery, overviewController.getRecentPayments);
router.get('/overview/quick-stats', validateOverviewRequest, overviewController.getQuickStats);

export default router;