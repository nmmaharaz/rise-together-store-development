import { z } from "zod";

export const upsertProfileSchema = z.object({
  body: z.object({
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    phone: z.string().optional(),

    dateOfBirth: z.coerce.date().optional(),

    avatar: z.string().url().optional(),
    coverPhoto: z.string().url().optional(),

    country: z.string().optional(),
    state: z.string().optional(),
    city: z.string().optional(),
    postalCode: z.string().optional(),
    address: z.string().optional(),

    tradeLicenseNumber: z.string().optional(),
    taxId: z.string().optional(),

    website: z.string().url().optional(),
    facebook: z.string().url().optional(),
    instagram: z.string().url().optional(),
    linkedin: z.string().url().optional(),

    language: z.string().optional(),
    timezone: z.string().optional(),
  }),
});