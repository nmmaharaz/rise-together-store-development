import httpStatus from "http-status";
import ApiError from "../../../../utils/apiErrors";
import { prisma } from "../../../lib/prisma";

const getAll = async () => {
  return prisma.deliveryZone.findMany({ orderBy: { createdAt: "desc" } });
};

const create = async (payload: any) => {
  return prisma.deliveryZone.create({ data: payload });
};

const update = async (id: string, payload: any) => {
  const exists = await prisma.deliveryZone.findUnique({ where: { id } });
  if (!exists) throw new ApiError(httpStatus.NOT_FOUND, "Delivery zone not found");

  return prisma.deliveryZone.update({ where: { id }, data: payload });
};

const updateStatus = async (id: string, status: "ACTIVE" | "INACTIVE") => {
  const exists = await prisma.deliveryZone.findUnique({ where: { id } });
  if (!exists) throw new ApiError(httpStatus.NOT_FOUND, "Delivery zone not found");

  return prisma.deliveryZone.update({ where: { id }, data: { status } });
};

const remove = async (id: string) => {
  const exists = await prisma.deliveryZone.findUnique({ where: { id } });
  if (!exists) throw new ApiError(httpStatus.NOT_FOUND, "Delivery zone not found");

  return prisma.deliveryZone.delete({ where: { id } });
};

export const DeliveryZoneService = {
  getAll,
  create,
  update,
  updateStatus,
  remove,
};