import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { cloudinary, isCloudinaryEnabled } from '../Configs/cloudinary';
import { env } from '../Configs/env';
import { HttpError } from '../Configs/error';
import { UPLOAD_DIR } from '../Configs/storage';
import { Media } from '../Models';
import { buildMeta, parsePaging } from '../Utils/helpers';

type Kind = 'image' | 'video' | 'raw';

const kindOf = (mime: string): Kind => (mime.startsWith('image/') ? 'image' : mime.startsWith('video/') ? 'video' : 'raw');

interface Stored {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
}

/** Storage adapter: Cloudinary when configured, local disk otherwise (development only). */
async function store(file: Express.Multer.File, kind: Kind): Promise<Stored> {
  if (isCloudinaryEnabled) {
    const result = await new Promise<{ secure_url: string; public_id: string; width?: number; height?: number }>(
      (resolve, reject) => {
        cloudinary.uploader
          .upload_stream({ folder: 'ahfid', resource_type: kind }, (err, r) =>
            err || !r ? reject(err || new Error('Upload failed')) : resolve(r),
          )
          .end(file.buffer);
      },
    );
    return { url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height };
  }
  const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
  const name = `${crypto.randomBytes(12).toString('hex')}${ext}`;
  await fs.promises.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `${env.publicApiUrl}/uploads/${name}`, publicId: `local:${name}` };
}

export async function saveUpload(file: Express.Multer.File | undefined, uploaderId: string) {
  if (!file) throw new HttpError(400, 'No file uploaded (field name: file)');
  const kind = kindOf(file.mimetype);
  const stored = await store(file, kind);
  return Media.create({
    name: file.originalname,
    url: stored.url,
    publicId: stored.publicId,
    resourceType: kind,
    mime: file.mimetype,
    bytes: file.size,
    width: stored.width,
    height: stored.height,
    uploadedBy: uploaderId,
  });
}

export async function listMedia(query: Record<string, unknown>) {
  const { page, limit, skip } = parsePaging(query, 40);
  const [data, total] = await Promise.all([
    Media.find().sort('-createdAt').skip(skip).limit(limit).lean(),
    Media.countDocuments(),
  ]);
  return { data, meta: buildMeta(page, limit, total) };
}

export async function updateAlt(id: string, alt: unknown) {
  const doc = await Media.findByIdAndUpdate(id, { alt: typeof alt === 'string' ? alt : undefined }, { new: true });
  if (!doc) throw new HttpError(404, 'Not found');
  return doc;
}

export async function deleteMedia(id: string) {
  const doc = await Media.findByIdAndDelete(id);
  if (!doc) throw new HttpError(404, 'Not found');
  if (doc.publicId?.startsWith('local:')) {
    await fs.promises.rm(path.join(UPLOAD_DIR, path.basename(doc.publicId.slice(6))), { force: true });
  } else if (isCloudinaryEnabled && doc.publicId) {
    await cloudinary.uploader.destroy(doc.publicId, { resource_type: doc.resourceType === 'image' ? 'image' : doc.resourceType });
  }
  return { id, deleted: true };
}
