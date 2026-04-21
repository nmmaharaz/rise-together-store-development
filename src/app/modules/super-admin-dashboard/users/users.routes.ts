import { Router } from 'express';
import { UserManagementController } from './users.controller';
import { authenticate, authorize } from '../../../middlewares/auth';
import { PermissionsController } from '../../permissions/permissions.controller';
import validateRequest from '../../../middlewares/validateRequest';
import { assignPermissionsSchema, changeRoleSchema, permissionIdParamSchema } from './users.validation';

const router = Router();
router.use(authenticate, authorize("DASHBOARD_ACCESS"));


// ─── Permissions ───
router.get('/:id/permissions', PermissionsController.findOne); //PERMISSIONiD
router.post('/:id/permissions', validateRequest(assignPermissionsSchema), UserManagementController.assignPermissions);
router.delete('/:id/permissions/:permissionId', validateRequest(permissionIdParamSchema), UserManagementController.removePermission);

// ─── User Stats ───
router.get("/stats", UserManagementController.getUserStats);

// ─── Users ───
router.get("/", UserManagementController.getAllUsers);
router.get("/:id", UserManagementController.getUserById);
router.patch("/:id/activate", UserManagementController.activateUser);
router.patch("/:id/deactivate", UserManagementController.deactivateUser);
router.patch("/:id/role",validateRequest(changeRoleSchema), UserManagementController.changeUserRole);


export default router;
