import z from "zod"
export const createDnsRecordZodSchema = z.object({
    body: z.object({
        type: z.string().min(1, "Domain type is required").max(100, "Domain type must be at most 100 characters long"),
        name: z.string().min(1, "Domain name is required").max(100, "Domain name must be at most 100 characters long"),
        value: z.string().min(2, "Domain value is required").max(100, "Domain value must be at most 100 characters long"),
    })
})

export const addDomainZodSchema = z.object({
    body: z.object({
        customDomain: z.string().min(1, "Custom domain is required").max(100, "Custom domain must be at most 100 characters long")
    })
})