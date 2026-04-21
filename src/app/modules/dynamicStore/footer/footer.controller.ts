import { Request, Response } from "express";

import { footerService } from "./footer.service";
import catchAsync from "../../../../utils/catchAsync";



const createFooter = catchAsync(
    async(req:Request,res:Response)=>{
        const {storeId} = req.params as {storeId : string};
        const payload = req.body;
        const result = await footerService.createFooter(storeId,payload);
        res.status(201).json({
            success : true,
            message : "Footer created successfully",
            data : result
        })
    }
)

const getFooterByStore = catchAsync(
    async(req:Request,res:Response)=>{
        const {storeId} = req.params as {storeId : string};
        const result = await footerService.getFooterByStore(storeId);
        res.status(200).json({
            success : true,
            message : "Footer fetched successfully",
            data : result
        })
    }
)

const updateFooter = catchAsync(
    async(req:Request,res:Response)=>{
        const {storeId} = req.params as {storeId : string};
        const payload = req.body;
        const result = await footerService.updateFooter(storeId,payload);
        res.status(200).json({
            success : true,
            message : "Footer updated successfully",
            data : result
        })

    }
)
const deleteFooter = catchAsync(
    async(req:Request,res:Response)=>{
        const {storeId} = req.params as {storeId : string};
        const result = await footerService.deleteFooter(storeId);
        res.status(200).json({
            success : true,
            message : "Footer deleted successfully",
            data : result
        })

    }
)


export const footerController = {
    createFooter,getFooterByStore,updateFooter,deleteFooter,
}