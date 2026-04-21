import { Router } from 'express';
import { OrderController } from './order.controller';
import { authenticate, authorize } from '../../../middlewares/auth';
import validateRequest from '../../../middlewares/validateRequest';
import { getOrdersValidationSchema, orderIdValidationSchema, updateOrderStatusValidationSchema } from './order.validation';

const router = Router();

router.use(authenticate, authorize("DASHBOARD_ACCESS"));

router.get('/stats', OrderController.getOrderStats);
router.get('/', validateRequest(getOrdersValidationSchema), OrderController.getAllOrders);
router.get('/:id', validateRequest(orderIdValidationSchema), OrderController.getOrderById);
router.patch('/:id/status', validateRequest(updateOrderStatusValidationSchema), OrderController.updateOrderStatus);
router.delete('/:id', validateRequest(orderIdValidationSchema), OrderController.softDeleteOrder);


export default router;