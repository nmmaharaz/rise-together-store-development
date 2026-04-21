import { z } from "zod";

const createAnnouncementSchema = z.object({
  body: z.object({
    message: z.string().optional(),

    backgroundColor: z.string().optional(),

    textColor: z.string().optional(),

    linkText: z.string().optional(),

    linkUrl: z.string().optional(),

    enabled: z.boolean().optional()
  })
});

const updateAnnouncementSchema = z.object({
  body: z.object({
    message: z.string().optional(),
    backgroundColor: z.string().optional(),
    textColor: z.string().optional(),
    linkText: z.string().optional(),
    linkUrl: z.string().optional(),
    enabled: z.boolean().optional()
  })
});

export const announcementValidation = {
  createAnnouncementSchema,
  updateAnnouncementSchema
};