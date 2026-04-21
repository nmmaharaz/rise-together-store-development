import { prisma } from "../../../lib/prisma";


const createAnnouncementBar = async (storeId: string, payload: any) => {
  const announcement = await prisma.announcementBar.create({
    data: {
      storeId,
      message: payload.message,
      backgroundColor: payload.backgroundColor,
      textColor: payload.textColor,
      linkText: payload.linkText,
      linkUrl: payload.linkUrl,
      enabled: payload.enabled ?? true,
    },
  });

  return announcement;
};

const getAnnouncementByStore = async (storeId: string) => {
  return await prisma.announcementBar.findUnique({
    where: { storeId },
  });
};

const updateAnnouncement = async (storeId: string, payload: any) => {
  return await prisma.announcementBar.update({
    where: { storeId },
    data: {
      message: payload.message,
      backgroundColor: payload.backgroundColor,
      textColor: payload.textColor,
      linkText: payload.linkText,
      linkUrl: payload.linkUrl,
      enabled: payload.enabled,
    },
  });
};

const deleteAnnouncement = async (storeId: string) => {
  return await prisma.announcementBar.delete({
    where: { storeId },
  });
};

export const announcementBarService = {
  createAnnouncementBar,
  getAnnouncementByStore,
  updateAnnouncement,
  deleteAnnouncement,
};