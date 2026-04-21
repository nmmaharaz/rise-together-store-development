import { Router } from "express";
import { PermissionsController } from "./permissions.controller";
import {
  createPermissionSchema,
  permissionIdParamSchema,
  updatePermissionSchema,
} from "./permissions.validation";
import validateRequest from "../../middlewares/validateRequest";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

router.use(authenticate);
// router.use(authorize("permission"));

router.post("/", PermissionsController.create,);
router.get("/", PermissionsController.findAll);
router.get("/:id", PermissionsController.findOne);
router.patch("/:id", validateRequest(updatePermissionSchema), PermissionsController.update,);
router.delete("/:id", validateRequest(permissionIdParamSchema),PermissionsController.delete,);

export const permissionsRouter = router;
