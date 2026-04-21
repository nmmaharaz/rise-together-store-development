import { Router } from 'express';
import { SubscriptionController } from './subscription.controller';
import { authenticate, authorize } from '../../../middlewares/auth';

const router = Router();
router.use(authenticate, authorize("DASHBOARD_ACCESS"));

router.get('/stats', SubscriptionController.getSubscriptionStats);
router.get('/', SubscriptionController.getAllSubscriptions);
router.get('/:id', SubscriptionController.getSubscriptionById);
router.patch('/:id/change-plan', SubscriptionController.changePlan);
router.patch('/:id/cancel', SubscriptionController.cancelSubscription);
router.patch('/:id/extend', SubscriptionController.extendSubscription);

export default router;