import { Request, Response } from "express";
import catchAsync from "../../../../utils/catchAsync";
import { heroImageService } from "./heroImage.service";



const createHeroImage = catchAsync(
    async(req:Request,res:Response)=>{
        const {storeId} = req.params as {storeId : string};
        const payload = req.body;
        const result = await heroImageService.createHeroImage(storeId,payload);
        res.status(201).json({
            success : true,
            message : "Hero image created successfully",
            data: result
        })
    }
)

const getHeroByStore = catchAsync(
    async(req:Request,res:Response)=>{
        const {storeId} = req.params as {storeId : string};
        const result = await heroImageService.getHeroByStore(storeId);
        res.status(200).json({
            success : true,
            message : "Hero image fetched successfully",
            data : result
        })
    }
)
const updateHero = catchAsync(
    async(req:Request,res:Response)=>{
        const {storeId} = req.params as {storeId : string};
        const payload = req.body;
        const result = await heroImageService.updateHero(storeId,payload);
        res.status(200).json({
            success : true,
            message : "Hero image updated successfully",
            data : result
        })
    }
)
const deleteHero = catchAsync(
    async(req:Request,res : Response)=>{
        const {storeId} = req.params as {storeId : string};
        const result = await heroImageService.deleteHero(storeId);
        res.status(200).json({
            success : true,
            message : "Hero image deleted successfully",
            data : result
        })
    }
)
export const heroImageController = {
    createHeroImage,
    getHeroByStore,
    updateHero,
    deleteHero
}