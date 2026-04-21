import { Server } from "socket.io";
import config from "../config";
import { ChatService } from "../modules/chat/chat.service";

let io: Server;

export const initSocket = (server: any) => {
  io = new Server(server, {
    cors: {
      origin: [config.frontend_url, "*"],
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("join", (userId: string) => {
      socket.join(userId);
      console.log(`User ${userId} joined notification room`);
    });

    // Chat system integration
    socket.on("join_chat", (conversationId: string) => {
      socket.join(conversationId);
      console.log(`User joined chat room: ${conversationId}`);
    });

    socket.on("send_message", async (data) => {
      const { conversationId, senderId, guestId, message } = data;
      try {
        const newMessage = await ChatService.createMessage(
          conversationId,
          senderId,
          guestId,
          message,
        );

        io.to(conversationId).emit("receive_message", newMessage);
      } catch (err) {
        console.error("Error saving message:", err);
      }
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected:", socket.id);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) throw new Error("Socket not initialized");
  return io;
};
