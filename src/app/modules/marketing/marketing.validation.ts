import { z } from 'zod';

const updateMarketingSchema = z.object({
  body: z.object({
    gtmId: z.string().trim().optional(),
    facebookPixel: z.string().trim().optional(),
    facebookAccessToken: z.string().trim().optional(),
    facebookTestCode: z.string().trim().optional(),
    tiktokPixel: z.string().trim().optional(),
    tiktokAccessToken: z.string().trim().optional(),
    tiktokTestCode: z.string().trim().optional(),
    googleConsoleKey: z.string().trim().optional(),
    facebookAppId: z.string().trim().optional(),
  }),
});

export const MarketingValidation = { updateMarketingSchema };