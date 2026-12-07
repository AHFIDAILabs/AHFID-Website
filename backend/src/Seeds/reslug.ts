/**
 * One-off maintenance: regenerates slugs that were auto-made from the title under the old rule, which split on
 * apostrophes ("Tiko's" -> "tiko-s"). Slugs that someone edited by hand are left alone.
 *   npx tsx src/Seeds/reslug.ts
 */
import { connectDatabase, disconnectDatabase } from '../Configs/db';
import { Capability, Partner, Person, Programme, Project, Publication, Tool } from '../Models';
import { slugify } from '../Utils/helpers';

const legacySlugify = (s: string) =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 96);

async function main() {
  await connectDatabase();
  const targets = [
    [Project, 'title'], [Publication, 'title'], [Programme, 'title'], [Capability, 'title'],
    [Person, 'name'], [Partner, 'name'], [Tool, 'name'],
  ] as const;
  for (const [model, field] of targets) {
    for (const doc of await (model as any).find().select(`slug ${field}`)) {
      const title = doc[field] as string;
      if (doc.slug === legacySlugify(title) && slugify(title) !== doc.slug) {
        console.log(`${model.modelName}: ${doc.slug} -> ${slugify(title)}`);
        doc.slug = slugify(title);
        await doc.save();
      }
    }
  }
  await disconnectDatabase();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
