import type { Model } from 'mongoose';
import { Person, Project, Publication } from '../Models';
import { escapeRegex } from '../Utils/helpers';

const MIN_QUERY_LENGTH = 2;

/** Public search across published projects, people and publications. */
export async function searchSite(rawQuery: string) {
  const q = rawQuery.trim();
  if (q.length < MIN_QUERY_LENGTH) return { projects: [], people: [], publications: [] };
  const rx = new RegExp(escapeRegex(q), 'i');
  const published = { status: 'published' };
  const find = (model: Model<any>, fields: string[], select: string) =>
    model
      .find({ ...published, $or: fields.map((f) => ({ [f]: rx })) })
      .select(select)
      .limit(8)
      .lean();

  const [projects, people, publications] = await Promise.all([
    find(Project, ['title', 'summary', 'client', 'locationText'], 'title slug summary locationText'),
    find(Person, ['name', 'role', 'expertise'], 'name slug role tier'),
    find(Publication, ['title', 'summary', 'tags'], 'title slug type date'),
  ]);
  return { projects, people, publications };
}
