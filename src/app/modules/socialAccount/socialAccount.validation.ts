import { z } from "zod";

const cuidRegex = /^c[^\s-]{8,}$/;
const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const urlRegex =
  /^(https?:\/\/)?([\w\-])+\.{1}([a-zA-Z]{2,63})([\/\w\-.~:?#[\]@!$&'()*+,;=]*)?$/;

// Create Social Account
export const createSocialAccountSchema = z.object({
  body: z.object({
    provider: z.string().min(2, "Provider name must be at least 2 characters"),

    providerLink: z
      .string()
      .regex(urlRegex, "Provider link must be a valid URL"),

    expiresAt: z.string().datetime().optional(),

    isActive: z.boolean().optional(),
  }),
});

// Update Social Account
export const updateSocialAccountSchema = z.object({
  body: z
    .object({
      provider: z.string().min(2).optional(),

      providerLink: z
        .string()
        .regex(urlRegex, "Provider link must be a valid URL")
        .optional(),

      expiresAt: z.string().datetime().optional(),

      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
});

// Social Account ID param
export const socialAccountIdSchema = z.object({
  params: z.object({
    id: z.string().regex(cuidRegex, "ID must be a valid CUID"),
  }),
});

// Toggle Status Validation
export const toggleSocialAccountSchema = z.object({
  params: z.object({
    id: z.string().regex(cuidRegex, "ID must be a valid CUID"),
  }),
});

// Types
export type CreateSocialAccountInput = z.infer<
  typeof createSocialAccountSchema
>["body"];

export type UpdateSocialAccountInput = z.infer<
  typeof updateSocialAccountSchema
>["body"];

export type SocialAccountIdParam = z.infer<typeof socialAccountIdSchema>;
