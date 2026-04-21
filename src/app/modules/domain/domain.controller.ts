import { Request, Response } from "express";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import { DomainService } from "./domain.service";
import dns from "dns/promises"
import config from "../../config";
import { formatCustomDomain } from "./domain.utils";

const createDnsRecord = catchAsync(async (req: Request, res: Response) => {
    const result = await DomainService.createDnsRecord(req.body);
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Dns record created successfully",
        data: result,
    });
});

const getDnsRecord = catchAsync(async (req: Request, res: Response) => {
    const result = await DomainService.getDnsRecord();
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Dns record retrieved successfully",
        data: result,
    });
});

const addDomain = catchAsync(async (req: Request, res: Response) => {
    const result = await DomainService.addDomain(req.body, req.user?.userId as string);
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Domain added successfully",
        data: formatCustomDomain(result),
    });
});

const getCustomDomain = catchAsync(async (req: Request, res: Response) => {
    const result = await DomainService.getCustomDomain(req.user?.userId as string);
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Custom domains retrieved successfully",
        data: formatCustomDomain(result),
    });
});


const getIpAddress = catchAsync(async (req: Request, res: Response) => {
    const records = await dns.resolve4(config.domain)
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Domain added successfully",
        data: records,
    });
});

export const DomianController = {
    createDnsRecord,
    getDnsRecord,
    addDomain,
    getIpAddress,
    getCustomDomain
}