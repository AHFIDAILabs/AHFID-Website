import type { ZodObject, ZodRawShape } from 'zod';
import { audit } from '../Services/audit';
import {
  createContent, getContent, listContent, removeContent, setContentStatus, updateContent, type ContentResource,
} from '../Services/contentService';
import { asyncHandler } from '../Utils/helpers';

/** True when the schema declares the field and allows it to be absent. */
function isOptionalField(schema: ZodObject<ZodRawShape>, key: string): boolean {
  const field = schema.shape[key] as unknown as { isOptional?: () => boolean } | undefined;
  return Boolean(field?.isOptional?.());
}

/** Fields that must never be cleared by sending null. */
const PROTECTED_FIELDS = new Set(['status', 'slug']);

/**
 * Builds the HTTP handlers for one content resource. Parsing and auditing happen here;
 * rules (publish permission, slugs, public visibility) live in contentService.
 */
export function createContentController(resource: ContentResource, schema: ZodObject<ZodRawShape>) {
  const name = resource.model.modelName;

  return {
    list: asyncHandler(async (req, res) => {
      res.json(await listContent(resource, req.query, req.user));
    }),

    getOne: asyncHandler(async (req, res) => {
      res.json({ data: await getContent(resource, String(req.params.idOrSlug), req.user) });
    }),

    create: asyncHandler(async (req, res) => {
      const doc = await createContent(resource, schema.parse(req.body), req.user);
      audit('content.create', req, { resource: name, id: String(doc.id) });
      res.status(201).json({ data: doc });
    }),

    update: asyncHandler(async (req, res) => {
      const id = String(req.params.id);
      // A null on an optional field means "clear it" (e.g. an emptied date); other values are validated normally.
      const raw: Record<string, unknown> = { ...req.body };
      const unset = Object.keys(raw).filter(
        (k) => raw[k] === null && !PROTECTED_FIELDS.has(k) && isOptionalField(schema, k),
      );
      for (const k of unset) delete raw[k];
      const doc = await updateContent(resource, id, schema.partial().parse(raw), req.user, unset);
      audit('content.update', req, { resource: name, id });
      res.json({ data: doc });
    }),

    setStatus: asyncHandler(async (req, res) => {
      const id = String(req.params.id);
      const doc = await setContentStatus(resource, id, req.body?.status, req.user);
      audit('content.status', req, { resource: name, id, note: String(req.body.status) });
      res.json({ data: doc });
    }),

    remove: asyncHandler(async (req, res) => {
      const id = String(req.params.id);
      const result = await removeContent(resource, id);
      audit('content.delete', req, { resource: name, id });
      res.json({ data: result });
    }),
  };
}
