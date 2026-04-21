import { Request, Response } from "express";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import { ChatService } from "./chat.service";
import { getIO } from "../../lib/socket";
import ApiError from "../../../utils/apiErrors";
import { v4 as uuidv4 } from "uuid";

const getConversation = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const options = {
    page: Number(req.query.page),
    limit: Number(req.query.limit),
    sortOrder: req.query.sortOrder as string,
  };

  const conversation = await ChatService.getConversation(
    id as string,
    req.user!.userId,
    options,
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Conversation fetched successfully",
    data: conversation,
  });
});

const sendMessage = catchAsync(async (req: Request, res: Response) => {
  const { conversationId, message } = req.body;

  const senderId = req.user!.userId;

  const newMessage = await ChatService.createMessage(
    conversationId,
    message,
    senderId,
  );

  const io = getIO();
  io.to(conversationId).emit("receive_message", newMessage);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Message sent successfully",
    data: newMessage,
  });
});

const getOrCreateConversation = catchAsync(
  async (req: Request, res: Response) => {
    const { participantIds, type } = req.body;

    const conversation = await ChatService.getOrCreateConversation(
      participantIds,
      type,
    );

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Conversation fetched or created successfully",
      data: conversation,
    });
  },
);

const getOrCreateGuestConversation = catchAsync(
  async (req: Request, res: Response) => {
    const { vendorId } = req.body;

    let guestId = req.cookies?.guestId;

    if (!guestId) {
      guestId = uuidv4();

      res.cookie("guestId", guestId, {
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000, 
        sameSite: "lax",
      });
    }

    const conversation = await ChatService.getOrCreateGuestConversation(
      vendorId,
      guestId,
    );

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Guest conversation created",
      data: conversation,
    });
  },
);

const getGuestConversation = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { page, limit } = req.query;

  const guestId = req.cookies?.guestId;

  if (!guestId) {
    throw new ApiError(401, "Guest session not found");
  }

  const result = await ChatService.getGuestConversation(id as string, guestId, {
    page: Number(page),
    limit: Number(limit),
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Conversation fetched successfully",
    data: result,
  });
});

const sendGuestMessage = catchAsync(async (req: Request, res: Response) => {
  const { conversationId, message } = req.body;

  const guestId = req.cookies?.guestId;

  if (!guestId) {
    throw new ApiError(401, "Guest session not found");
  }

  const newMessage = await ChatService.createMessage(
    conversationId,
    message,
    undefined,
    guestId,
  );

  res.cookie("guestId", guestId, {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    sameSite: "lax",
  });

  const io = getIO();
  io.to(conversationId).emit("receive_message", newMessage);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Guest message sent successfully",
    data: newMessage,
  });
});

const deleteConversation = catchAsync(async (req: Request, res: Response) => {
  const { conversationId } = req.params;

  const userId = req.user!.userId;
  const guestId = req.cookies?.guestId;

  const result = await ChatService.deleteConversation(
    conversationId as string,
    userId,
    guestId,
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: result.message,
    data: null,
  });
});

export const ChatController = {
  getConversation,
  sendMessage,
  getOrCreateConversation,
  getOrCreateGuestConversation,
  getGuestConversation,
  sendGuestMessage,deleteConversation
};
