import { z } from "zod";

// HELPERS

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const uuidSchema = z
  .string()
  .min(1, "ID is required")
  .regex(uuidRegex, "Invalid UUID format");

const booleanSchema = z.boolean().refine((val) => typeof val === "boolean", {
  message: "Value must be true or false",
});

// PERMISSION INPUT (helper)

export const permissionInputSchema = z.object({
  permissionId: uuidSchema,
  allowed: booleanSchema.optional(),
});

// ASSIGN ROLE + PERMISSIONS TO USER

export const assignRolePermissionsSchema = z.object({
  body: z.object({
    userId: uuidSchema,
    roleId: uuidSchema,
    permissions: z
      .array(permissionInputSchema)
      .min(1, "At least one permission is required"),
  }),
});

// USER ID PARAM

export const userIdParamSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});

// USER + PERMISSION PARAMS

export const userPermissionParamSchema = z.object({
  params: z.object({
    userId: uuidSchema,
    permissionId: uuidSchema,
  }),
});

// UPDATE USER PERMISSION

export const updateUserPermissionSchema = z.object({
  body: z.object({
    allowed: booleanSchema,
  }),
});

// INFERRED TYPES

export type PermissionInput = z.infer<typeof permissionInputSchema>;

export type AssignRolePermissionsInput = z.infer<
  typeof assignRolePermissionsSchema
>["body"];

export type UserIdParam = z.infer<typeof userIdParamSchema>["params"];

export type UserPermissionParam = z.infer<
  typeof userPermissionParamSchema
>["params"];

export type UpdateUserPermissionInput = z.infer<
  typeof updateUserPermissionSchema
>["body"];
