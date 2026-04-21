import httpStatus from "http-status";
import { CreateFaqInput, UpdateFaqInput } from "./faq.validation";
import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";

/**
 * CREATE FAQ
 */
export const createFaq = async (storeId: string, payload: CreateFaqInput) => {
  return prisma.faq.create({
    data: {
      ...payload,
      storeId,
    },
  });
};

/**
 * GET ALL FAQS (ADMIN)
 */
export const getAllFaqs = async (storeId: string) => {
  const faqs = await prisma.faq.findMany({
    where: { storeId },
    orderBy: { order: "asc" },
    select: {
      id: true,
      question: true,
      answer: true,
      isActive: true,
      order: true,
    },
  });

  return {
    total: faqs.length,
    storeId: storeId,
    data: faqs,
  };
};

/**
 * GET SINGLE FAQ
 */
export const getSingleFaq = async (id: string) => {
  const faq = await prisma.faq.findUnique({
    where: { id },
    select: {
      id: true,
      question: true,
      answer: true,
      isActive: true,
      order: true,
      storeId: true,
    },
  });

  if (!faq) {
    throw new ApiError(httpStatus.NOT_FOUND, "FAQ not found");
  }

  return faq;
};

/**
 * UPDATE FAQ
 */
export const updateFaq = async (id: string, payload: UpdateFaqInput) => {
  await getSingleFaq(id); // ensure exists

  return prisma.faq.update({
    where: { id },
    data: payload,
    select: {
      id: true,
      question: true,
      answer: true,
      isActive: true,
      order: true,
      storeId: true,
    },
  });
};

/**
 * DELETE FAQ
 */
export const deleteFaq = async (id: string) => {
  await getSingleFaq(id);

  return prisma.faq.delete({
    where: { id },
  });
};

/**
 * PUBLIC FAQ (STORE FRONT)
 */
export const getStoreFaqs = async (storeId: string) => {
  const faqs = await prisma.faq.findMany({
    where: {
      storeId,
      isActive: true,
    },
    orderBy: { order: "asc" },
    select: {
      id: true,
      question: true,
      answer: true,
      order: true,
    },
  });

  return {
    total: faqs.length,
    storeId: storeId,
    data: faqs,
  };
};
