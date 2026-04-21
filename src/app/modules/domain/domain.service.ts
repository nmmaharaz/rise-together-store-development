import { DomainType, Prisma } from "@prisma/client"
import { JwtPayload } from "jsonwebtoken"
import { prisma } from "../../lib/prisma"
import { checkARecord, checkCNAME } from "./domain.utils"

const createDnsRecord = async (payload: Prisma.DnsRecordCreateInput) => {
    return await prisma.dnsRecord.create({
        data: payload
    })
}

const getDnsRecord = async () => {
    return await prisma.dnsRecord.findMany({})
}

const addDomain = async (payload: Prisma.StoreDomainCreateInput, userId: string) => {
    const user = await prisma.user.findUnique({ where: { id: userId } })

    if (!user?.storeId) {
        throw new Error("User does not have a store associated");
    }

    const aOk = await checkARecord(payload.customDomain as string)
    const cnameOk = await checkCNAME(`www.${payload.customDomain}`)

    if (!aOk && !cnameOk) {
        throw new Error("Domain is not properly configured. Please make sure to set up an A record pointing to our server IP or a CNAME record pointing to our platform domain.")
    }

    await prisma.storeDomain.create({
        data: {
            customDomain: payload.customDomain,
            storeId: user.storeId,
            isVerified: true,
            status: "ACTIVE",
            type: DomainType.CUSTOM,
            verifiedAt: new Date(),
        }
    })

    return { message: "Domain added successfully" }
}

const getCustomDomain = async (userId: string) => {
    const user = await prisma.user.findUnique({ where: { id: userId } })

    if (!user?.storeId) {
        throw new Error("User does not have a store associated");
    }

    return await prisma.storeDomain.findFirst({
        where: {
            storeId: user.storeId
        }
    })
}


export const DomainService = {
    createDnsRecord,
    getDnsRecord,
    addDomain,
    getCustomDomain
}