import {z} from "zod";

export const createHeroImageValidation = z.object({
    params : z.object({
        storeId : z.string().min(1,"StoreId is required"),
    }),
    body : z.object({
        title : z.string().optional(),
        subtitle : z.string().optional(),
        imageUrl : z.string().min(1,"Image URL is required"),
        buttonLink : z.string().optional(),
        buttonText : z.string().optional(),
        order : z.number().optional(),
    })
})

export const updateHeroImageValidation = z.object({
    params : z.object({
        id : z.string().min(1,"Hero Image Id is required"),
    }),
    body : z.object({
        title : z.string().optional(),
        subtitle : z.string().optional(),
        imageUrl : z.string().optional(),
        buttonLink : z.string().optional(),
        buttonText : z.string().optional(),
        order : z.number().optional(),
    })
})