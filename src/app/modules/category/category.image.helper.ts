import { deleteFromCloudinary, uploadToCloudinary } from "../../../utils/cloudinary";

export const handleCategoryImage = async (
  file?: Express.Multer.File,
  existingPublicId?: string | null,
  existingUrl?: string | null,
) => {
  let image = existingUrl ?? null;
  let publicId = existingPublicId ?? null;

  if (file) {
    if (existingPublicId) {
      await deleteFromCloudinary(existingPublicId);
    }

    const uploaded = await uploadToCloudinary(file);

    image = uploaded.secure_url;
    publicId = uploaded.public_id;
  }

  return { image, publicId };
};