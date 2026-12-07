import type { FileRef, ImageRef } from './types';

export interface Option { value: string; label: string }

interface Base { name: string; label: string; hint?: string; required?: boolean }

export type Field =
  | (Base & { kind: 'text' | 'url' | 'email'; placeholder?: string })
  | (Base & { kind: 'textarea'; rows?: number; placeholder?: string })
  | (Base & { kind: 'number'; min?: number })
  | (Base & { kind: 'boolean' })
  | (Base & { kind: 'select'; options: Option[]; allowEmpty?: boolean })
  | (Base & { kind: 'date' | 'datetime' })
  | (Base & { kind: 'tags'; placeholder?: string })
  | (Base & { kind: 'textlist'; rows?: number; addLabel?: string })
  | (Base & { kind: 'group'; sub: Field[]; addLabel: string; itemName: string })
  | (Base & { kind: 'object'; sub: Field[] })
  | (Base & { kind: 'ref'; resource: string; params?: Record<string, string> })
  | (Base & { kind: 'refs'; resource: string; params?: Record<string, string>; manage?: boolean; max?: number })
  | (Base & { kind: 'image'; cropPreview?: boolean })
  | (Base & { kind: 'images'; max?: number; altOptional?: boolean; captioned?: boolean })
  | (Base & { kind: 'file' })
  | (Base & { kind: 'json' });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Section { title: string; description?: string; fields: Field[]; when?: (values: Record<string, any>) => boolean }

/** Label shown for a referenced document. */
export const REF_LABEL_KEY: Record<string, string> = {
  projects: 'title', people: 'name', tools: 'name', publications: 'title', terms: 'name', capabilities: 'title',
  programmes: 'title', partners: 'name', testimonials: 'author', jobs: 'title',
};
export function refLabel(resource: string, doc: unknown): string {
  if (!doc || typeof doc === 'string') return typeof doc === 'string' ? doc : '';
  const d = doc as Record<string, unknown>;
  return String(d[REF_LABEL_KEY[resource] || 'title'] || d.title || d.name || d._id || '');
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Values = Record<string, any>;

const pad = (n: number) => String(n).padStart(2, '0');
function toDateInput(v: unknown, withTime: boolean): string {
  if (!v) return '';
  const d = new Date(v as string);
  if (Number.isNaN(d.getTime())) return '';
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return withTime ? `${date}T${pad(d.getHours())}:${pad(d.getMinutes())}` : date;
}

const isEmpty = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

/** API document -> editable form values. */
export function toFormValues(doc: Values | null | undefined, fields: Field[]): Values {
  const out: Values = {};
  for (const f of fields) {
    const v = doc?.[f.name];
    switch (f.kind) {
      case 'boolean': out[f.name] = !!v; break;
      case 'date': out[f.name] = toDateInput(v, false); break;
      case 'datetime': out[f.name] = toDateInput(v, true); break;
      case 'number': out[f.name] = v === undefined || v === null ? '' : String(v); break;
      case 'tags': case 'textlist': out[f.name] = Array.isArray(v) ? [...v] : []; break;
      case 'group': out[f.name] = Array.isArray(v) ? v.map((it: Values) => toFormValues(it, f.sub)) : []; break;
      case 'object': out[f.name] = toFormValues(v, f.sub); break;
      case 'ref': out[f.name] = v ?? null; break;
      case 'refs': out[f.name] = Array.isArray(v) ? [...v] : []; break;
      case 'image': case 'file': out[f.name] = v && v.url ? { ...v } : null; break;
      case 'images': out[f.name] = Array.isArray(v) ? v.filter((i: ImageRef) => i?.url).map((i: ImageRef) => ({ ...i })) : []; break;
      case 'json': out[f.name] = v === undefined ? '' : JSON.stringify(v, null, 2); break;
      default: out[f.name] = v ?? '';
    }
  }
  return out;
}

const idOf = (x: unknown): string | null => (typeof x === 'string' ? x : x && typeof x === 'object' ? ((x as { _id?: string })._id ?? null) : null);

/**
 * Form values -> API payload.
 * create (default): empty optional scalars are omitted.
 * clear: for updates on the top-level record, emptied optional scalars are sent as null, which the API treats as
 * "clear this field" (omitted keys mean "unchanged"). Required fields and the slug are never nulled.
 * Nested objects and repeatable groups are replaced wholesale by the API, so they omit empties either way.
 */
export function toPayload(values: Values, fields: Field[], clear = false): Values {
  const out: Values = {};
  for (const f of fields) {
    const v = values[f.name];
    switch (f.kind) {
      case 'boolean': out[f.name] = !!v; break;
      case 'number':
        if (!isEmpty(v)) out[f.name] = Number(v);
        else if (clear && !f.required) out[f.name] = null;
        break;
      case 'date':
        if (!isEmpty(v)) out[f.name] = v;
        else if (clear && !f.required) out[f.name] = null;
        break;
      case 'datetime':
        if (!isEmpty(v)) out[f.name] = new Date(v).toISOString();
        else if (clear && !f.required) out[f.name] = null;
        break;
      case 'tags': case 'textlist':
        out[f.name] = ((v as string[]) || []).map((s) => s.trim()).filter(Boolean); break;
      case 'group':
        out[f.name] = ((v as Values[]) || [])
          .map((it) => toPayload(it, f.sub))
          .filter((it) => Object.values(it).some((x) => !(x === false || isEmpty(x))));
        break;
      case 'object': out[f.name] = toPayload(v || {}, f.sub); break;
      case 'ref': out[f.name] = idOf(v); break;
      case 'refs': out[f.name] = ((v as unknown[]) || []).map(idOf).filter(Boolean); break;
      case 'image': {
        const i = v as ImageRef | null;
        out[f.name] = i?.url ? { url: i.url, publicId: i.publicId, alt: i.alt, width: i.width, height: i.height } : null; break;
      }
      case 'images':
        out[f.name] = ((v as ImageRef[]) || []).filter((i) => i?.url).map((i) => ({ url: i.url, publicId: i.publicId, alt: i.alt, width: i.width, height: i.height, ...(f.captioned ? { label: (i as ImageRef & { label?: string }).label || '' } : {}) }));
        break;
      case 'file': {
        const i = v as FileRef | null;
        out[f.name] = i?.url ? { url: i.url, publicId: i.publicId, name: i.name, bytes: i.bytes, mime: i.mime } : null; break;
      }
      case 'json': {
        const s = String(v ?? '').trim();
        if (s) out[f.name] = JSON.parse(s);
        break;
      }
      case 'select':
        if (!isEmpty(v)) out[f.name] = v;
        else if (clear && !f.required) out[f.name] = null;
        break;
      default:
        // An empty slug must be omitted so the API generates one (an empty string would be stored).
        if (f.name === 'slug' && isEmpty(v)) break;
        if (clear && !f.required && isEmpty(v)) { out[f.name] = null; break; }
        out[f.name] = typeof v === 'string' ? v : v ?? '';
    }
  }
  return out;
}

/** Client-side checks that mirror the API's required/format rules. Keys are dotted paths. */
export function validate(values: Values, fields: Field[], prefix = ''): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const path = prefix + f.name;
    const v = values?.[f.name];
    if (f.kind === 'group') {
      ((v as Values[]) || []).forEach((it, i) => Object.assign(errors, validate(it, f.sub, `${path}.${i}.`)));
      continue;
    }
    if (f.kind === 'object') { Object.assign(errors, validate(v || {}, f.sub, `${path}.`)); continue; }
    if (f.kind === 'json' && !isEmpty(v)) {
      try { JSON.parse(String(v)); } catch { errors[path] = 'This is not valid JSON'; }
      continue;
    }
    if (f.kind === 'images') {
      ((v as ImageRef[]) || []).forEach((img, i) => { if (!f.altOptional && !img?.alt?.trim()) errors[`${path}.${i}`] = 'Describe each photo for people who cannot see it'; });
      continue;
    }
    if (f.required && (f.kind === 'boolean' ? false : isEmpty(v))) { errors[path] = `${f.label} is required`; continue; }
    if (f.kind === 'email' && !isEmpty(v) && !/^\S+@\S+\.\S+$/.test(String(v))) errors[path] = 'Enter a valid email address';
    if (f.kind === 'url' && !isEmpty(v) && !/^(https?:\/\/|\/|mailto:)/i.test(String(v))) errors[path] = 'Use a full link starting with https:// (or a path starting with /)';
    if (f.kind === 'number' && !isEmpty(v) && Number.isNaN(Number(v))) errors[path] = 'Enter a number';
  }
  return errors;
}

export function flattenFields(fields: Field[]): Field[] {
  return fields.flatMap((f) => (f.kind === 'group' || f.kind === 'object' ? [f, ...flattenFields(f.sub)] : [f]));
}

export function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
