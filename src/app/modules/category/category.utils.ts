export const formatCategory = (category: any) => {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
    isActive: category.isActive,
    publicId: category.publicId,
    storeId: category.storeId,
  };
};
