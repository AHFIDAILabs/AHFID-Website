import multer from 'multer';
import { HttpError } from '../Configs/error';
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } from '../Configs/storage';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_UPLOAD_TYPES.has(file.mimetype)) cb(null, true);
    else cb(new HttpError(400, 'Only images (JPG, PNG, WebP, SVG, GIF), PDF, MP4 and WebM files are allowed'));
  },
});

/** Expects a single multipart field named "file". */
export const uploadSingle = upload.single('file');
