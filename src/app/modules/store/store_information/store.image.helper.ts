import { uploadToCloudinary, deleteFromCloudinary } from "../../../../utils/cloudinary";

export const handleStoreLogo = async (
  file: Express.Multer.File | undefined,
  existingPublicId?: string | null,
  existingUrl?: string | null,
) => {
  let logoUrl = existingUrl ?? null;
  let publicId = existingPublicId ?? null;

  // IF NEW FILE UPLOADED
  if (file) {
    // delete old image if exists
    if (existingPublicId) {
      await deleteFromCloudinary(existingPublicId);
    }

    // upload new image
    const uploadResult = await uploadToCloudinary(file);

    logoUrl = uploadResult.secure_url;
    publicId = uploadResult.public_id;
  }

  return { logoUrl, publicId };
};