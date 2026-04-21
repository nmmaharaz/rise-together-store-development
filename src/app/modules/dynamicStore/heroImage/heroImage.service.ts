import { prisma } from "../../../lib/prisma"



const createHeroImage = async(storeId : string,payload : any)=>{
  const hero = await prisma.hero.create({
    data: {
      storeId,
      slides: {
        create: payload.slides
      }
    },
    include: {
      slides: {
        orderBy: {
          order: "asc"
        }
      }
    }
  });

  return hero;
}

const getHeroByStore = async (storeId: string) => {
  const hero = await prisma.hero.findUnique({
    where: { storeId },
    include: {
      slides: {
        orderBy: {
          order: "asc"
        }
      }
    }
  });

  return hero;
};

const updateHero = async (storeId: string, payload: any) => {
  return await prisma.$transaction(async (tx) => {

    const hero = await tx.hero.findUnique({
      where: { storeId }
    });

    if (!hero) {
      throw new Error("Hero not found");
    }

    // Delete old slides
    await tx.heroSlide.deleteMany({
      where: { heroId: hero.id }
    });

    // Create new slides
    const updatedHero = await tx.hero.update({
      where: { id: hero.id },
      data: {
        slides: {
          create: payload.slides
        }
      },
      include: {
        slides: {
          orderBy: { order: "asc" }
        }
      }
    });

    return updatedHero;
  });
};

const deleteHero = async (storeId: string) => {
  return await prisma.$transaction(async (tx) => {

    const hero = await tx.hero.findUnique({
      where: { storeId }
    });

    if (!hero) {
      throw new Error("Hero not found");
    }

    // Delete slides first
    await tx.heroSlide.deleteMany({
      where: { heroId: hero.id }
    });

    // Delete hero
    await tx.hero.delete({
      where: { id: hero.id }
    });

    return true;
  });
};
export const heroImageService = {
    createHeroImage,getHeroByStore,updateHero,deleteHero,
}