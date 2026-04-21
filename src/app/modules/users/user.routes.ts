import { Router } from "express";
import { UserController } from "./user.controller";
import validateRequest from "../../middlewares/validateRequest";
import {
  assignRolePermissionsSchema,
  //UpdateUserPermissionSchema,
  userIdParamSchema,
  //UserPermissionParamSchema,
} from "./users.validation";

// import { isSuperAdmin } from "../../middlewares/isSuperAdmin";

const router = Router();

/**
 * Get all users
 */
router.get(
  "/",
  // isSuperAdmin,
  UserController.getAll,
);

/**
 * Get single user
 */
router.get("/:id", UserController.getOne);

/**
 * Delete user
 */
router.delete(
  "/:id",
  validateRequest(userIdParamSchema),
  UserController.delete,
);

/**
 * Assign role + permissions to user
 */
router.post(
  "/assign-role-permissions",
  // isSuperAdmin,
  validateRequest(assignRolePermissionsSchema),
  UserController.assignRolePermissions,
);

router.patch(
  "/:userId/permissions/:permissionId",

  UserController.updatePermission,
);

export const UserRoutes = router;
