import { z } from 'zod';

// ─── User Queries ───
export const getUsersQuerySchema = z.object({
  role: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sortBy: z.enum(['createdAt', 'name', 'email']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const userIdParamSchema = z.object({
  id: z.string().uuid('Invalid user ID'),
});


// ─── Role ───
export const changeRoleSchema = z.object({
  body: z.object({
    roleName: z.string().min(2).max(50).transform(val => val.toUpperCase()),
  }),

  params: z.object({
    id: z.string().uuid(),
  }),

  query: z.object({}).optional(),
});

// ─── Permission ───

export const permissionIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid user ID'),
    permissionId: z.string().uuid('Invalid permission ID'),
  }),
});

export const assignPermissionsSchema = z.object({
body: z.object({
  permissionIds: z
    .array(z.string().uuid())
    .min(1),
}).strict(),
});

export type GetUsersQuery = z.infer<typeof getUsersQuerySchema>;

export type ChangeRoleBody = z.infer<typeof changeRoleSchema>['body'];
