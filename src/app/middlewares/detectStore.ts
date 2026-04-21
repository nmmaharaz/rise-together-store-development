import { NextFunction, Request, Response } from "express";
import config from "../config";
import { prisma } from "../lib/prisma";
import { DomainStatus } from "@prisma/client";

export const detectStore = async (req: Request, res: Response, next: NextFunction) => {
    const host = req.headers.host

    let store = null

    if (host?.includes(config.domain)) {
        const sub = host.split(".")[0]

        store = await prisma.storeDomain.findFirst({
            where: {
                subdomain: sub
            }
        })

        if (store?.customDomain) {
            throw new Error("Custom domain is already set for this store. Please access the store using the custom domain.")
        }
    } else {
        store = await prisma.storeDomain.findFirst({
            where: {
                customDomain: host,
                status: DomainStatus.ACTIVE
            }
        })
    }

    if (!store) {
        return res.status(404).json({ message: "Store not found" })
    }
    (req as any).store = store
    next()
}