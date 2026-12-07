import type { Model } from 'mongoose';
import { HttpError } from '../Configs/error';
import type { AuthUser, Paginated } from '../Types';
import { buildMeta, escapeRegex, isObjectId, parsePaging, queryString, slugify } from '../Utils/helpers';
import { scheduleSiteRebuild } from './rebuild';

/** Describes one content collection to the generic content service. */
export interface ContentResource {
  model: Model<any>;
  /** Fields matched by the ?q= search. */
  searchFields?: string[];
  /** Query-string params that map 1:1 onto document fields. */
  filterFields?: string[];
  /** Paths populated on read. */
  populate?: string[];
  /** Default sort (Mongo sort string). */
  sort?: string;
  /** Has a draft/review/published/archived status. The public only ever sees published. */
  publishable?: boolean;
  /** Field the slug is generated from when none is supplied. */
  slugFrom?: string;
}

const STATUSES = ['draft', 'review', 'published', 'archived'];

/** Only admins may publish, whichever operation sets the status. */
function assertCanSetStatus(status: unknown, actor?: AuthUser) {
  if (status === 'published' && actor?.role !== 'admin') {
    throw new HttpError(403, 'Only admins can publish');
  }
}

async function uniqueSlug(model: Model<any>, base: string): Promise<string> {
  let slug = base || 'item';
  let n = 1;
  while (await model.exists({ slug })) slug = `${base}-${++n}`;
  return slug;
}

export async function listContent(
  resource: ContentResource,
  query: Record<string, unknown>,
  actor?: AuthUser,
): Promise<Paginated<unknown>> {
  const { model, searchFields = [], filterFields = [], populate = [], sort = '-createdAt', publishable = false } = resource;
  const { page, limit, skip } = parsePaging(query);
  const filter: Record<string, unknown> = {};

  if (publishable) {
    if (!(actor && query.all === '1')) filter.status = 'published';
    else {
      const status = queryString(query.status);
      if (status && STATUSES.includes(status)) filter.status = status;
    }
  }
  for (const field of filterFields) {
    const v = queryString(query[field]);
    if (v !== undefined && v !== '') filter[field] = v === 'true' ? true : v === 'false' ? false : v;
  }
  const q = queryString(query.q)?.trim();
  if (q && searchFields.length) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = searchFields.map((f) => ({ [f]: rx }));
  }

  let find = model.find(filter).sort(queryString(query.sort) ?? sort).skip(skip).limit(limit);
  for (const p of populate) find = find.populate(p);
  const [data, total] = await Promise.all([find.lean(), model.countDocuments(filter)]);
  return { data, meta: buildMeta(page, limit, total) };
}

export async function getContent(resource: ContentResource, key: string, actor?: AuthUser) {
  const { model, populate = [], publishable = false } = resource;
  const filter: Record<string, unknown> = isObjectId(key) ? { _id: key } : { slug: key };
  if (publishable && !actor) filter.status = 'published';
  let find = model.findOne(filter);
  for (const p of populate) find = find.populate(p);
  const doc = await find.lean();
  if (!doc) throw new HttpError(404, 'Not found');
  return doc;
}

export async function createContent(resource: ContentResource, input: Record<string, unknown>, actor?: AuthUser) {
  const { model, publishable = false, slugFrom } = resource;
  const body = { ...input };
  assertCanSetStatus(body.status, actor);
  if (slugFrom && !body.slug && typeof body[slugFrom] === 'string') {
    body.slug = await uniqueSlug(model, slugify(body[slugFrom] as string));
  }
  if (publishable && body.status === 'published' && !body.publishedAt) body.publishedAt = new Date();
  const doc = await model.create(body);
  scheduleSiteRebuild(`${model.modelName} created`);
  return doc;
}

export async function updateContent(
  resource: ContentResource,
  id: string,
  input: Record<string, unknown>,
  actor?: AuthUser,
  unset: string[] = [],
) {
  const { model, publishable = false } = resource;
  const body = { ...input };
  assertCanSetStatus(body.status, actor);
  if (publishable && body.status === 'published') {
    const existing = await model.findById(id).select('publishedAt').lean<{ publishedAt?: Date }>();
    if (existing && !existing.publishedAt && !body.publishedAt) body.publishedAt = new Date();
  }
  const update: Record<string, unknown> = { $set: body };
  if (unset.length) update.$unset = Object.fromEntries(unset.map((k) => [k, 1]));
  const doc = await model.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  if (!doc) throw new HttpError(404, 'Not found');
  scheduleSiteRebuild(`${model.modelName} updated`);
  return doc;
}

export async function setContentStatus(resource: ContentResource, id: string, status: unknown, actor?: AuthUser) {
  if (typeof status !== 'string' || !STATUSES.includes(status)) throw new HttpError(400, 'Invalid status');
  // Editors can move work to review but only admins can publish.
  assertCanSetStatus(status, actor);
  const update: Record<string, unknown> = { status };
  if (status === 'published') update.publishedAt = new Date();
  const doc = await resource.model.findByIdAndUpdate(id, update, { new: true });
  if (!doc) throw new HttpError(404, 'Not found');
  scheduleSiteRebuild(`${resource.model.modelName} status -> ${status}`);
  return doc;
}

export async function removeContent(resource: ContentResource, id: string) {
  const doc = await resource.model.findByIdAndDelete(id);
  if (!doc) throw new HttpError(404, 'Not found');
  scheduleSiteRebuild(`${resource.model.modelName} deleted`);
  return { id, deleted: true };
}
