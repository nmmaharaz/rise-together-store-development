// // src/customerAuth/customerAuth.controller.ts
// import { Request, Response }    from "express";
// import * as customerAuthService from "./customerAuth.service";
// import sendResponse from "../../../utils/sendResponse";
// import catchAsync from "../../../utils/catchAsync";

// /* ---------------- REGISTER ---------------- */
// export const signup = catchAsync(async (req: Request, res: Response) => {
//   // req.store is guaranteed here because resolveStore middleware runs first
//   const storeId = req.store!.id;

//   const result = await customerAuthService.registerCustomer(req.body, storeId);

//   sendResponse(res, {
//     statusCode: 201,
//     success:    true,
//     message:    "Registered successfully",
//     data:       result,
//   });
// });

// /* ---------------- LOGIN ---------------- */
// export const signin = catchAsync(async (req: Request, res: Response) => {
//   const storeId = req.store!.id;

//   const result = await customerAuthService.loginCustomer(req.body, storeId);

//   sendResponse(res, {
//     statusCode: 200,
//     success:    true,
//     message:    "Login successful",
//     data:       result,
//   });
// });

// /* ---------------- GET PROFILE ---------------- */
// // Protected — requires customerAuthMiddleware
// export const getProfile = catchAsync(async (req: Request, res: Response) => {
//   const userId  = req.user!.userId;
//   const storeId = req.store!.id;

//   const result = await customerAuthService.getCustomerProfile(userId, storeId);

//   sendResponse(res, {
//     statusCode: 200,
//     success:    true,
//     message:    "Profile retrieved successfully",
//     data:       result,
//   });
// });