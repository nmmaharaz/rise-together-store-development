import { z } from "zod";

//Reusable helpers

const requiredString = (field: string) =>
  z.string().min(1, `${field} is required`);

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const uuidSchema = z
  .string()
  .min(1, "ID is required")
  .regex(uuidRegex, "Invalid UUID format");

export const roleNameSchema = requiredString("Role name");

//CREATE permission
export const createPermissionSchema = z.object({
  body: z.object({
    name: z.string().min(3, "Permission name must be at least 3 characters"),
    type: z.enum(["VENDOR", "ADMIN"]),
    roleNames: z
      .array(roleNameSchema)
      .min(1, "At least one role must be provided")
      .optional(),
  }),
});

//UPDATE permission
export const updatePermissionSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),

  body: z
    .object({
      name: z
        .string()
        .min(3, "Permission name must be at least 3 characters")
        .optional(),

      roleNames: z
        .array(roleNameSchema)
        .min(1, "At least one role must be provided")
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update",
    }),
});

//PARAMS (GET / DELETE)
export const permissionIdParamSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});

//Inferred Types (single source of truth)

export type CreatePermissionInput = z.infer<
  typeof createPermissionSchema
>["body"];

export type UpdatePermissionInput = z.infer<
  typeof updatePermissionSchema
>["body"];

export type PermissionIdParam = z.infer<
  typeof permissionIdParamSchema
>["params"];
