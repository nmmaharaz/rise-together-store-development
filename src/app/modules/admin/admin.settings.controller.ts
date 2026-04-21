import { Request, Response } from "express";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";
import httpStatus from "http-status";
import { AdminService } from "./admin.service";

const toggleNotifications = catchAsync(async (req: Request, res: Response) => {
  const { enabled } = req.body;

  const result = await AdminService.toggleGlobalNotifications(Boolean(enabled));

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Notification setting updated",
    data: result,
  });
});

const getSettings = catchAsync(async (_req: Request, res: Response) => {
  const result = await AdminService.getGlobalSettings();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Settings fetched",
    data: result,
  });
});

// const broadcastEmail = catchAsync(async (req: Request, res: Response) => {
//   const payload = req.body
  
//   const result = await AdminService.broadcastEmail(req.body);

  

//   sendResponse(res, {
//     statusCode: httpStatus.OK,
//     success: true,
//     message: "Broadcast done",
//     data: result,
//   });
// });
const broadcastEmail = catchAsync(async (req, res) => {
  const { subject, message } = req.body;

  //  immediately respond
  res.status(202).json({
    success: true,
    message: "Broadcast queued",
  });

  // run in background (still same node process)
  AdminService.broadcastEmail({ subject, message }).catch(console.error);
});

export const AdminController = {
  toggleNotifications,
  getSettings,
  broadcastEmail,
};