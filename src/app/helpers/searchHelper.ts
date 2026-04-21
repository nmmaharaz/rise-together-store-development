export const buildSearchConditions = (
  searchTerm: string | undefined,
  searchableFields: string[]
) => {
  if (!searchTerm) return {};

  return {
    OR: searchableFields.map((field) => ({
      [field]: {
        contains: searchTerm,
        mode: "insensitive",
      },
    })),
  };
};
