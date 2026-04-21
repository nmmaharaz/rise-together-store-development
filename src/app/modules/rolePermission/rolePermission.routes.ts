import express from "express";
import * as rolePermissionController from "./rolePermission.controller";

const router = express.Router();

// Assign single permission
router.post(
  "/assign",

  rolePermissionController.assignPermission,
);

// Assign multiple permissions
router.post(
  "/assign-multiple",

  rolePermissionController.assignMultiplePermissions,
);

// Get role permissions
router.get(
  "/:roleId",

  rolePermissionController.getRolePermissions,
);

// Update permission
router.patch(
  "/update",

  rolePermissionController.updateRolePermission,
);

// Remove permission
router.delete(
  "/remove",

  rolePermissionController.removePermission,
);

export const rolePermissionRoutes = router;
