import { prisma } from "../../../lib/prisma";


const createTestimonial = async (storeId: string, payload: any) => {
  const testimonial = await prisma.testimonial.create({
    data: {
      name: payload.name,
      message: payload.message,
      imageUrl: payload.imageUrl,
      storeId
    }
  });

  return testimonial;
};

const getTestimonials = async (storeId: string) => {
  return await prisma.testimonial.findMany({
    where: { storeId },
    orderBy: { id: "desc" }
  });
};

const updateTestimonial = async (id: string, payload: any) => {
  return await prisma.testimonial.update({
    where: { id },
    data: payload
  });
};

const deleteTestimonial = async (id: string) => {
  // First find testimonial
  const testimonial = await prisma.testimonial.findUnique({
    where: { id }
  });

  if (!testimonial) {
    throw new Error("Testimonial not found");
  }
  // Delete
  return await prisma.testimonial.delete({
    where: { id }
  });
};

export const testimonialService = {
    createTestimonial,getTestimonials,updateTestimonial,deleteTestimonial
}