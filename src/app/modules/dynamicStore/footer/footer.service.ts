import { prisma } from "../../../lib/prisma";


// Create a new footer
const createFooter = async (storeId: string, data: {
  description?: string;
  logoUrl?: string;
  copyrightText?: string;
  newsletterText?: string;
  newsletterEnabled?: boolean;
  socialLinks?: { platform: string; url: string }[];
  linkColumns?: { title: string; order?: number; links?: { label: string; url: string; order?: number }[] }[];
}) => {
  const footer = await prisma.footer.create({
    data: {
      storeId,
      description: data.description,
      logoUrl: data.logoUrl,
      copyrightText: data.copyrightText,
      newsletterText: data.newsletterText,
      newsletterEnabled: data.newsletterEnabled ?? false,
      socialLinks: {
        create: data.socialLinks ?? []
      },
      linkColumns: {
        create: data.linkColumns?.map(col => ({
          title: col.title,
          order: col.order ?? 0,
          links: {
            create: col.links ?? []
          }
        })) ?? []
      }
    },
    include: {
      socialLinks: true,
      linkColumns: {
        include: {
          links: true
        }
      }
    }
  });

  return footer;
};

// Get a footer by storeId
const getFooterByStore = async (storeId: string) => {
  return await prisma.footer.findUnique({
    where: { storeId },
    include: {
      socialLinks: true,
      linkColumns: {
        include: {
          links: true
        }
      }
    }
  });
};

// Update footer
const updateFooter = async (storeId: string, data: Partial<{
  description: string;
  logoUrl: string;
  copyrightText: string;
  newsletterText: string;
  newsletterEnabled: boolean;
}>) => {
  return await prisma.footer.update({
    where: { storeId },
    data
  });
};

// Delete footer and all nested data
const deleteFooter = async (storeId: string) => {
  // First delete nested data
  const footer = await prisma.footer.findUnique({ where: { storeId }, include: { linkColumns: { include: { links: true } }, socialLinks: true }});
  if (!footer) return null;

  // Delete links
  for (const col of footer.linkColumns) {
    await prisma.footerLink.deleteMany({ where: { columnId: col.id } });
  }

  // Delete columns
  await prisma.footerColumn.deleteMany({ where: { footerId: footer.id } });

  // Delete social links
  await prisma.socialLink.deleteMany({ where: { footerId: footer.id } });

  // Delete footer
  return await prisma.footer.delete({ where: { id: footer.id } });
};


export const footerService = {
    createFooter,getFooterByStore,updateFooter,deleteFooter,
}