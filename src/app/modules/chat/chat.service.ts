import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";
import { IOptions, paginationHelper } from "../../helpers/paginationHelper";

const getConversation = async (
  conversationId: string,
  userId: string,
  options?: IOptions,
) => {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      type: true,
      participants: { select: { userId: true } },
      messages: {
        select: {
          id: true,
          senderId: true,
          message: true,
          isRead: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!conversation) throw new ApiError(404, "Conversation not found");

  const isParticipant = conversation.participants.some(
    (p) => p.userId === userId,
  );
  if (!isParticipant)
    throw new ApiError(403, "You are not allowed to view this conversation");

  // Pagination
  const { page, limit, skip } = paginationHelper.calculatePagination(
    options || {},
  );

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    skip,
    take: limit,
  });

  const participantIds = conversation.participants.map((p) => p.userId);

  return {
    id: conversation.id,
    type: conversation.type,
    participants: participantIds,
    page,
    limit,
    messages,
  };
};

const createMessage = async (
  conversationId: string,
  message: string,
  senderId?: string,
  guestId?: string,
) => {
  if (!senderId && !guestId) {
    throw new ApiError(400, "Sender information missing");
  }

  const participant = await prisma.conversationParticipant.findFirst({
    where: {
      conversationId,
      OR: [
        senderId ? { userId: senderId } : undefined,
        guestId ? { guestId: guestId } : undefined,
      ].filter(Boolean) as any,
    },
  });

  if (!participant) {
    throw new ApiError(
      403,
      "You are not allowed to send messages in this conversation",
    );
  }

  const data: any = {
    conversationId,
    message,
  };

  if (senderId) data.senderId = senderId;
  if (guestId) data.guestId = guestId;

  const newMessage = await prisma.message.create({
    data,
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      lastActivityAt: new Date(),
    },
  });

  return newMessage;
};

const createConversation = async (
  participantIds: string[],
  type: "ADMIN_VENDOR" | "VENDOR_CUSTOMER",
) => {
  let finalParticipants = [...participantIds];

  if (type === "ADMIN_VENDOR") {
    const admins = await prisma.user.findMany({
      where: {
        role: {
          name: "ADMIN",
        },
      },
      select: { id: true },
    });

    const adminIds = admins.map((a) => a.id);

    finalParticipants = [...participantIds, ...adminIds];
  }

  if (type === "VENDOR_CUSTOMER") {
    if (participantIds.length !== 2) {
      throw new ApiError(
        400,
        "Vendor-Customer conversation must contain exactly 2 users",
      );
    }
  }

  const conversation = await prisma.conversation.create({
    data: { type },
  });

  const participants = finalParticipants.map((userId) => ({
    conversationId: conversation.id,
    userId,
  }));

  await prisma.conversationParticipant.createMany({
    data: participants,
  });

  return conversation;
};

const getOrCreateConversation = async (
  participantIds: string[],
  type: "ADMIN_VENDOR" | "VENDOR_CUSTOMER",
) => {
  const existingConversation = await prisma.conversation.findFirst({
    where: {
      type,
      participants: {
        every: {
          userId: { in: participantIds },
        },
      },
    },
    select: {
      id: true,
    },
  });

  if (existingConversation) return existingConversation;

  return createConversation(participantIds, type);
};

const getOrCreateGuestConversation = async (
  vendorId: string,
  guestId: string,
) => {
  const existing = await prisma.conversation.findFirst({
    where: {
      type: "GUEST_VENDOR",
      participants: {
        some: { guestId },
      },
      AND: {
        participants: {
          some: { userId: vendorId },
        },
      },
    },
  });

  if (existing) {
    await prisma.conversation.update({
      where: { id: existing.id },
      data: { lastActivityAt: new Date() },
    });

    return existing;
  }

  const conversation = await prisma.conversation.create({
    data: {
      type: "GUEST_VENDOR",
      participants: {
        create: [{ userId: vendorId }, { guestId }],
      },
    },
  });

  return conversation;
};

const getGuestConversation = async (
  conversationId: string,
  guestId: string,
  options?: IOptions,
) => {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      participants: true,
    },
  });

  if (!conversation) {
    throw new ApiError(404, "Conversation not found");
  }

  const isParticipant = conversation.participants.some(
    (p) => p.guestId === guestId,
  );

  if (!isParticipant) {
    throw new ApiError(403, "You are not allowed to view this conversation");
  }

  const { page, limit, skip } = paginationHelper.calculatePagination(
    options || {},
  );

  const messages = await prisma.message.findMany({
    where: { conversationId },
    select: {
      id: true,
      guestId: true,
      message: true,
      isRead: true,
    },
    orderBy: { createdAt: "asc" },
    skip,
    take: limit,
  });

  return {
    id: conversation.id,
    type: conversation.type,
    page,
    limit,
    messages,
  };
};

const deleteConversation = async (
  conversationId: string,
  userId?: string,
  guestId?: string,
) => {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      participants: true,
    },
  });

  if (!conversation) {
    throw new ApiError(404, "Conversation not found");
  }

  const isParticipant = conversation.participants.some(
    (p) => p.userId === userId || p.guestId === guestId,
  );

  if (!isParticipant) {
    throw new ApiError(403, "You are not allowed to delete this conversation");
  }

  await prisma.conversation.delete({
    where: { id: conversationId },
  });

  return { message: "Conversation deleted successfully" };
};

export const ChatService = {
  getConversation,
  createMessage,
  createConversation,
  getOrCreateConversation,
  getOrCreateGuestConversation,
  getGuestConversation,
  deleteConversation,
};
