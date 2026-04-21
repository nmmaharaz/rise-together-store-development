export const sanitizeStore = (store: any) => {
  if (!store) return store;

  const {
    createdAt,
    updatedAt,
    publicId,
    ...cleanStore
  } = store;

  return cleanStore;
};