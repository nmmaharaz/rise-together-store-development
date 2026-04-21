import express from "express";
import { OrderController } from "./order.controller";
import validateRequest from "../../middlewares/validateRequest";
import { authenticate, authorize } from "../../middlewares/auth";
import { OrderValidation } from "./order.validation";

const router = express.Router();

router.use(authenticate);
// router.use(authorize("orders"));

router.post("/", authenticate, OrderController.createOrder);
router.get("/", OrderController.getAllOrders);
router.get("/summary", OrderController.getOrderSummary);
router.get("/:id", OrderController.getSingleOrder);
router.patch(
  "/:id",
  validateRequest(OrderValidation.updateOrderZodSchema),
  OrderController.updateOrder,
);
router.delete(
  "/:id",
  OrderController.deleteOrder,
);

export const OrderRoutes = router;