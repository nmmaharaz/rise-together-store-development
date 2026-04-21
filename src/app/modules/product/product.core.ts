import { prisma } from "../../lib/prisma";
import { uploadProductImages, uploadVariantImages, splitFiles } from "./product.helper";
import { generateUniqueSlug } from "../../helpers/generateUniqueSlug";
import { ProductStatus } from "@prisma/client";

/* ================= COMMON VARIANT PROCESS ================= */
export const processVariants = async (
  tx: any,
  variants: any[] = [],
  uploadedVariantImages: any,
) => {
  return Promise.all(
    variants.map(async (v, index) => {
      const attributeLinks = await Promise.all(
        (v.attributes || []).map(async (a: any) => {
          const attribute = await tx.attribute.upsert({
            where: { name: a.name },
            update: {},
            create: { name: a.name },
          });

          const value = await tx.attributeValue.upsert({
            where: {
              attributeId_value: {
                attributeId: attribute.id,
                value: a.value,
              },
            },
            update: {},
            create: {
              attributeId: attribute.id,
              value: a.value,
            },
          });

          return { attributeValueId: value.id };
        }),
      );

      return {
        sku: v.sku,
        price: Number(v.price),
        basePrice: Number(v.basePrice ?? 0),
        stock: Number(v.stock ?? 0),
        weight: Number(v.weight ?? 0),
        isDefault: v.isDefault ?? false,
        media: uploadedVariantImages[index] || [],
        processedAttributes: attributeLinks,
      };
    }),
  );
};