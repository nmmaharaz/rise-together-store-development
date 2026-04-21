
import { Request , Response} from "express";
import catchAsync from "../../../utils/catchAsync";
import { cartService } from "./cart.service";
import { logger } from "../../../utils/logger";


// || "8b47a6bc-6ed9-461f-b857-42ec9053a5e9"
const addToCart = catchAsync(
    async(req:Request,res:Response)=>{
    const actorUserId = req.user?.userId as string;
    const { productId, quantity } = req.body;
    const result = await cartService.addToCart(actorUserId, productId, quantity);
    logger.info(`Cart action: user ${actorUserId || "unknown"}, product ${productId}, action: added`);

    res.status(201).json({
        success : true,
        message : "Product added to cart",
        data : result
    })
    }
)

const getMyCart = catchAsync(
    async(req:Request,res:Response)=>{
        const userId = req.user?.userId as string ;

        const result = await cartService.getMyCart(userId);
        res.status(200).json({
            status : true,
            success : "User cart fetched successfully",
            data : result
        })
    }
)
const removeCartItem = catchAsync(
    async(req:Request,res:Response)=>{
        const {id} = req.params as {id : string};
        const result = await cartService.removeCartItem(id);
        logger.info(`Cart action:  product ${id}, action: removed`);

        res.status(200).json({
            status : true,
            success : "Cart item removed successfully",
            data : result
        })
    }
)

const updateCartItem = catchAsync(
  async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const { quantity } = req.body;

    const result = await cartService.updateCartItem(id, quantity);

    logger.info(`Cart action: item ${id}, action: updated, quantity: ${quantity}`);

    res.status(200).json({
      success: true,
      message: "Cart item updated successfully",
      data: result
    });
  }
);

const clearCart = catchAsync(
    async(req:Request,res:Response)=>{
        const userId = req.user?.userId || "8b47a6bc-6ed9-461f-b857-42ec9053a5e9";

        const result = await cartService.clearCart(userId);
        logger.info(`Cart action: user ${userId || "unknown"}, Action: removed all items from cart`);
        res.status(200).json({
            status : true,
            success : "All cart items removed succcessfully",
            data : result
        })
    }
)

export const cartController = {
    addToCart,getMyCart,removeCartItem,updateCartItem,clearCart,
} 