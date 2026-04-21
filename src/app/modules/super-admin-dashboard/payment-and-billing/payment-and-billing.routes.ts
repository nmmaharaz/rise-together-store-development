import { Router } from 'express';
import { PaymentBillingController } from './payment-and-billing.controller';
import { authenticate, authorize } from '../../../middlewares/auth';

const router = Router();
router.use(authenticate, authorize("DASHBOARD_ACCESS"));

router.get('/stats', PaymentBillingController.getPaymentStats);
router.get('/', PaymentBillingController.getAllPayments);
router.get('/:id', PaymentBillingController.getPaymentById);

export default router;