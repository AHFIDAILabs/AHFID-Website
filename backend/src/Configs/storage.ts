import fs from 'fs';
import path from 'path';
import { isCloudinaryEnabled } from './cloudinary';

/** Local fallback for uploads when Cloudinary is not configured. */
export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

if (!isCloudinaryEnabled) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const ALLOWED_UPLOAD_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif',
  'application/pdf',
  'video/mp4', 'video/webm',
]);
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
