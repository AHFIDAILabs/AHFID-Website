import * as cloudinaryModule from 'cloudinary';
import { env } from './env';

type CloudinaryV2 = typeof cloudinaryModule.v2;

// The package exposes v2 as a named and as a default-nested export depending on the module loader.
const exportsShape = cloudinaryModule as unknown as { v2?: CloudinaryV2; default?: { v2: CloudinaryV2 } };
export const cloudinary = (exportsShape.v2 ?? exportsShape.default?.v2) as CloudinaryV2;

/** True when credentials are present. Otherwise uploads fall back to local disk (development only). */
export const isCloudinaryEnabled = Boolean(
  env.cloudinary.url || (env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret),
);

if (env.cloudinary.url) {
  // cloudinary v2 configures itself from the CLOUDINARY_URL environment variable.
  cloudinary.config({ secure: true });
} else if (isCloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}
