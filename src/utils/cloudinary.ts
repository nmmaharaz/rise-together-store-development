import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import multer from "multer";

/* ================= CONFIG ================= */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
  secure: true,
});

/* ================= MULTER ================= */
const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB safety
  },
});

/* ================= SAFE UPLOAD ================= */
export const uploadToCloudinary = (
  file: Express.Multer.File,
): Promise<UploadApiResponse> => {
  return new Promise((resolve, reject) => {
    if (!file?.buffer) {
      return reject(new Error("No file buffer found"));
    }

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "products",
        resource_type: "auto",
        timeout: 60000, // 60s timeout
      },
      (error, result) => {
        if (error) {
          console.error("Cloudinary upload error:", error);
          return reject(error);
        }

        if (!result) {
          return reject(new Error("Cloudinary upload failed"));
        }

        resolve(result);
      },
    );

    stream.end(file.buffer);
  });
};

/* ================= SAFE DELETE ================= */
export const deleteFromCloudinary = async (publicId: string) => {
  try {
    if (!publicId) return null;

    // DO NOT remove extension blindly
    const cleanId = publicId;

    const result = await cloudinary.uploader.destroy(cleanId, {
      resource_type: "image",
      invalidate: true,
    });

    return result;
  } catch (error) {
    console.error("Cloudinary delete error:", error);
    return null;
  }
};
