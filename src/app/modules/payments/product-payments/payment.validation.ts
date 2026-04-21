import { z } from "zod";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const createProductPaymentSchema = z.object({
  body: z.object({
    orderId: z
      .string()
      .regex(uuidRegex, "orderId must be a valid ID"),
  }),
});