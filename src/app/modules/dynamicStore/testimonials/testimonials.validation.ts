import {z} from "zod";

export const createTestimonialValidation = z.object({
    params : z.object({
        storeId : z.string().min(1,"StoreId is required"),
    }),
    body : z.object({
        name : z.string().min(1,"Name is required"),
        message: z.string().min(1,"Message is required"),
        imageUrl : z.string().min(1,"Image URL is required")
    })
})

export const updateTestimonialValidation = z.object({
    params : z.object({
        id : z.string().min(1,"Testimonial Id is required"),
    }),
    body : z.object({
        name : z.string().optional(),
        message: z.string().optional(),
        imageUrl : z.string().optional()
    })
})