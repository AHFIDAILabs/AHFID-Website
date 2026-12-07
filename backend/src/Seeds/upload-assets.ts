/**
 * Uploads backend/seed-assets/** to Cloudinary (folder ahfid/seed) and writes
 * src/Seeds/assets.json mapping a key -> { url, publicId, width, height }.
 * Re-running is safe: public ids are deterministic and overwritten.
 *   npx tsx src/seed/upload-assets.ts
 */
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';

if (!process.env.CLOUDINARY_URL) throw new Error('CLOUDINARY_URL is not set');
cloudinary.config({ secure: true });

const root = path.resolve(process.cwd(), 'seed-assets');
const out: Record<string, { url: string; publicId: string; width: number; height: number }> = {};

async function main() {
  for (const group of fs.readdirSync(root)) {
    for (const file of fs.readdirSync(path.join(root, group))) {
      const key = `${group}/${path.parse(file).name}`;
      const r = await cloudinary.uploader.upload(path.join(root, group, file), {
        folder: `ahfid/seed/${group}`,
        public_id: path.parse(file).name,
        overwrite: true,
        resource_type: 'image',
      });
      out[key] = { url: r.secure_url, publicId: r.public_id, width: r.width, height: r.height };
      console.log('uploaded', key);
    }
  }
  fs.writeFileSync(path.resolve(process.cwd(), 'src/Seeds/assets.json'), JSON.stringify(out, null, 2));
  console.log('wrote src/Seeds/assets.json');
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
