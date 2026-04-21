import { prisma } from "../lib/prisma";

const getVendorStoreId = async (vendorId: string) => {
  const store = await prisma.store.findFirst({
    where: { userId: vendorId },
    select: { id: true },
  });

  if (!store) {
    throw new Error("Store not found for this vendor");
  }

  return store.id;
};

export default getVendorStoreId;
