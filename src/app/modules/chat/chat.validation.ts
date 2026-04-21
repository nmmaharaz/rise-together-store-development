import { z } from "zod";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const createConversation = z.object({
  body: z.object({
    participantIds: z.array(z.string().regex(uuidRegex, "Must be a valid ID")),
    type: z.enum(["ADMIN_VENDOR", "VENDOR_CUSTOMER"]),
  }),
});

const getConversation = z.object({
  params: z.object({
    id: z.string().regex(uuidRegex, "Must be a valid ID"),
  }),
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

const sendMessage = z.object({
  body: z.object({
    conversationId: z.string().regex(uuidRegex, "Must be a valid ID"),
    message: z.string().min(1, "Message cannot be empty").max(2000),
  }),
});

const createGuestConversation = z.object({
  body: z.object({
    vendorId: z.string().regex(uuidRegex, "Must be a valid ID"),
    guestId: z.string().min(3),
  }),
});

const getGuestConversation = z.object({
  params: z.object({
    id: z.string().regex(uuidRegex, "Must be a valid ID"),
  }),
  query: z.object({
    guestId: z.string(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});

const sendGuestMessage = z.object({
  body: z.object({
    conversationId: z.string().regex(uuidRegex, "Must be a valid ID"),
    guestId: z.string(),
    message: z.string().min(1).max(2000),
  }),
});

export const ChatValidation = {
  createConversation,
  getConversation,
  sendMessage,
  createGuestConversation,
  getGuestConversation,
  sendGuestMessage,
};
