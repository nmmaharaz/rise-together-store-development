import { Router } from "express";
import { cartController } from "./cart.controller";




const router = Router();

router.post("/",cartController.addToCart)

// Get user cart
router.get("/", cartController.getMyCart);

// Remove item
router.delete("/:id", cartController.removeCartItem);

// Update cart item quantity
router.patch("/:id", cartController.updateCartItem);

// Remove all items from cart
router.delete("/all",cartController.clearCart)

export const cartRouter = router;