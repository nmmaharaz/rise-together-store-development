import { Router } from 'express';
import { StoreManagementController } from './store.controller';
import { authenticate, authorize } from '../../../middlewares/auth';

const router = Router();
router.use(authenticate, authorize("DASHBOARD_ACCESS"));


// fixme: add validation

router.get('/stats', StoreManagementController.getStoreStats);
router.get('/', StoreManagementController.getAllStores);
router.get('/:id', StoreManagementController.getStoreById);
router.patch('/:id', StoreManagementController.patchStore); 
router.patch('/:id/suspend', StoreManagementController.suspendStore);
router.patch('/:id/unsuspend', StoreManagementController.unsuspendStore);
router.delete('/:id', StoreManagementController.softDeleteStore);

export default router;