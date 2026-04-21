import { Router } from "express";
import { ChatController } from "./chat.controller";
import { authenticate } from "../../middlewares/auth";

const router = Router();

// -------- Guest APIs --------
router.post(
  "/conversation/get-or-create/guest",
  ChatController.getOrCreateGuestConversation,
);
router.get("/conversation/guest/:id", ChatController.getGuestConversation);
router.post("/message/guest", ChatController.sendGuestMessage);

// -------- Authenticated APIs --------
router.use(authenticate);

router.get("/conversation/:id", ChatController.getConversation);
router.post(
  "/conversation/get-or-create",
  ChatController.getOrCreateConversation,
);
router.post("/message", ChatController.sendMessage);
router.delete("/hard/:conversationId", ChatController.deleteConversation);

export const chatRoutes = router;
