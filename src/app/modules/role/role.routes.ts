import { Router } from "express";
import { RoleController } from "./role.controller";
import {
  createRoleSchema,
  updateRoleSchema,
  roleIdParamSchema,
} from "./role.validation";
import validateRequest from "../../middlewares/validateRequest";

import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

router.use(authenticate);
router.use(authorize("role"));

router.post("/", validateRequest(createRoleSchema), RoleController.create);

router.get("/", RoleController.getAll);

router.get("/:id", validateRequest(roleIdParamSchema), RoleController.getOne);

router.patch("/:id", validateRequest(updateRoleSchema), RoleController.update);

router.delete(
  "/:id",
  validateRequest(roleIdParamSchema),
  RoleController.delete,
);

export const roleRouter = router;
