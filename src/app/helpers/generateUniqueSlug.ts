export const generateUniqueSlug = async (
  text: string,
  model: any,
  field: string = "slug"
): Promise<string> => {
  const baseSlug = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

  let slug = baseSlug;
  let count = 1;

  while (
    await model.findUnique({
      where: { [field]: slug },
      select: { [field]: true },
    })
  ) {
    slug = `${baseSlug}-${count++}`;
  }

  return slug;
};

export const cleanString = (input: string, slugify = false) => {
  const cleaned = input.trim().replace(/\s+/g, slugify ? "-" : " ");
  return slugify ? cleaned.toLowerCase() : cleaned;
};
