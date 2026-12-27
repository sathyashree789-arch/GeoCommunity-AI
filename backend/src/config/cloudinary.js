

import { v2 as cloudinary } from "cloudinary";

if (process.env.CLOUDINARY_URL?.trim()) {
  cloudinary.config();
} else {
  const cloudinarySettings = Object.fromEntries(
    Object.entries({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
      api_key: process.env.CLOUDINARY_API_KEY?.trim(),
      api_secret: process.env.CLOUDINARY_API_SECRET?.trim()
    }).filter(([, value]) => value)
  );

  cloudinary.config(cloudinarySettings);
}

const { cloud_name, api_key, api_secret } = cloudinary.config();

export const isCloudinaryConfigured = Boolean(
  cloud_name && api_key && api_secret
);

export default cloudinary;
