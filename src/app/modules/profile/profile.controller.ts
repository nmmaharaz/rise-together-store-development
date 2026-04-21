import { Request, Response } from "express";
import httpStatus from "http-status";
import { ProfileService } from "./profile.service";
import catchAsync from "../../../utils/catchAsync";
import sendResponse from "../../../utils/sendResponse";

import { deleteFromCloudinary, uploadToCloudinary } from "../../../utils/cloudinary";
import ApiError from "../../../utils/apiErrors";

const upsertProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;

  const existingProfile = await ProfileService.getMyProfileOptional(userId);

  let avatarUrl;
  let avatarPublicId;

  let coverUrl;
  let coverPublicId;

  if (req.files) {
    const files = req.files as {
      avatar?: Express.Multer.File[];
      coverPhoto?: Express.Multer.File[];
    };

    // 🔹 AVATAR
    if (files.avatar?.[0]) {
      try {
        const uploaded = await uploadToCloudinary(files.avatar[0]);

        avatarUrl = uploaded.secure_url;
        avatarPublicId = uploaded.public_id;

        // delete old AFTER upload success
        if (existingProfile?.avatarPublicId) {
          await deleteFromCloudinary(existingProfile.avatarPublicId);
        }
      } catch {
        throw new ApiError(500, "Avatar upload failed");
      }
    }

    // 🔹 COVER PHOTO
    if (files.coverPhoto?.[0]) {
      try {
        const uploaded = await uploadToCloudinary(files.coverPhoto[0]);

        coverUrl = uploaded.secure_url;
        coverPublicId = uploaded.public_id;

        // delete old AFTER upload success
        if (existingProfile?.coverPublicId) {
          await deleteFromCloudinary(existingProfile.coverPublicId);
        }
      } catch {
        throw new ApiError(500, "Cover photo upload failed");
      }
    }
  }

  const result = await ProfileService.upsertProfile(userId, {
    ...req.body,

    avatar: avatarUrl || req.body.avatar,
    avatarPublicId,

    coverPhoto: coverUrl || req.body.coverPhoto,
    coverPublicId,
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Profile saved successfully",
    data: result,
  });
});

const getMyProfile = catchAsync(async (req: Request, res: Response) => {
  // Ensure req.user exists (provided by authenticate middleware)
  const userId = req.user?.userId;

  if (!userId) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "You are not authorized");
  }

  const result = await ProfileService.getMyProfile(userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Profile retrieved successfully",
    data: result,
  });
});

const getAllProfiles = catchAsync(async (_req: Request, res: Response) => {
  const result = await ProfileService.getAllProfiles();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Profiles retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const deleteProfileById = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  await ProfileService.deleteProfileById(id as string);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Profile deleted successfully",
    data: null,
  });
});

export const ProfileController = {
  upsertProfile,
  getMyProfile,
  getAllProfiles,
  deleteProfileById,
};
