import { Request, Response } from "express";

import { testimonialService } from "./testimonials.service";
import catchAsync from "../../../../utils/catchAsync";


const createTestimonial = catchAsync(
    async(req:Request,res:Response)=>{
        const {storeId} = req.params as {storeId : string};
        const payload = req.body;
        const result = await testimonialService.createTestimonial(storeId,payload);
        res.status(201).json({
            success : true,
            message : "Testimonail created successfully",
            data : result
        })
    }
)
const getTestimonials = catchAsync(
    async(req:Request,res:Response)=>{
        const {storeId} = req.params as {storeId : string};
        const result = await testimonialService.getTestimonials(storeId);
        res.status(200).json({
            success : true,
            message : "Testimonials fetched successfully",
            data : result
        })
    }
)



// Update
const updateTestimonial = async (req: Request, res: Response) => {
  const { id } = req.params as {id : string};

  const result = await testimonialService.updateTestimonial(id,req.body);

  res.status(200).json({
    success: true,
    data: result
  });
};

// Delete
const deleteTestimonial = async (req: Request, res: Response) => {
  const { id } = req.params as {id : string};

  await testimonialService.deleteTestimonial(id);

  res.status(200).json({
    success: true,
    message: "Testimonial deleted successfully"
  });
};


export const testimonialController = {
    createTestimonial,
    getTestimonials,  
    updateTestimonial,
    deleteTestimonial
}