import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";
import httpStatus from "http-status";

const profileSelect = {
  id: true,
  firstName: true,
  lastName: true,
  phone: true,
  dateOfBirth: true,
  avatar: true,
  coverPhoto: true,
  country: true,
  state: true,
  city: true,
  postalCode: true,
  address: true,
  tradeLicenseNumber: true,
  taxId: true,
  website: true,
  facebook: true,
  instagram: true,
  linkedin: true,
  language: true,
  timezone: true,
  isVerified: true,
  completedProfile: true,
};

const upsertProfile = async (userId: string, payload: any) => {
  const existing = await prisma.userProfile.findUnique({
    where: { userId },
  });

  // ✅ remove undefined fields
  const cleanPayload = Object.fromEntries(
    Object.entries(payload).filter(([_, v]) => v !== undefined)
  );

  // ✅ merge existing + new for correct completion check
  const merged = {
    ...existing,
    ...cleanPayload,
  };

  const completedProfile =
    !!merged.firstName &&
    !!merged.lastName &&
    !!merged.phone &&
    !!merged.country;

  if (existing) {
    return prisma.userProfile.update({
      where: { userId },
      data: {
        ...cleanPayload,
        completedProfile,
      },
      select: profileSelect,
    });
  }

  return prisma.userProfile.create({
    data: {
      userId,
      ...cleanPayload,
      completedProfile,
    },
    select: profileSelect,
  });
};


// ✅ helper (no error if not found)
const getMyProfileOptional = async (userId: string) => {
  return prisma.userProfile.findUnique({
    where: { userId },
  });
};


const getMyProfile = async (userId: string) => {
  const profile = await prisma.userProfile.findUnique({
    where: { userId },
    select: profileSelect,
  });

  if (!profile) {
    throw new ApiError(httpStatus.NOT_FOUND, "Profile not found");
  }

  return profile;
};

const getAllProfiles = async (page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const data = await prisma.userProfile.findMany({
    skip,
    take: limit,
  });

  const total = await prisma.userProfile.count();

  return {
    meta: { total, page, limit },
    data,
  };
};

const deleteProfileById = async (id: string) => {
  const existing = await prisma.userProfile.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "Profile not found");
  }

  await prisma.userProfile.delete({
    where: { id },
  });

  return null;
};

export const ProfileService = {
  upsertProfile,
  getMyProfile,
  getMyProfileOptional,
  getAllProfiles,
  deleteProfileById,
};
