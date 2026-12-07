'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Eye, EyeOff, FileText, Image as ImageIcon, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { api, qs } from '@/lib/api';
import { refLabel, type Field } from '@/lib/forms';
import type { Doc, FileRef, ImageRef } from '@/lib/types';
import { formatBytes } from '@/lib/types';
import { MediaPicker } from '../MediaPicker';
import { useAuth } from '@/lib/auth';
import { Button, StatusBadge, cx, useConfirm, useDebounced, useToast } from '../ui/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const inputCls =
  'w-full rounded border bg-white px-3 py-2 text-sm placeholder:text-gray-light disabled:bg-surface disabled:text-gray-mid';

export function FieldShell({
  id, label, hint, error, required, children, inline,
}: {
  id: string; label: string; hint?: string; error?: string; required?: boolean; children: React.ReactNode; inline?: boolean;
}) {
  return (
    <div className={cx(inline && 'flex items-center gap-2')}>
      {!inline && (
        <label htmlFor={id} className="mb-1 block text-[13px] font-semibold">
          {label}
          {required && <span className="text-red" aria-hidden> *</span>}
          {required && <span className="sr-only"> (required)</span>}
        </label>
      )}
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs text-gray-mid">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="mt-1 text-xs font-semibold text-error">{error}</p>}
    </div>
  );
}

/* ---------- Reorder helper ---------- */
function move<T>(arr: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const c = [...arr];
  [c[i], c[j]] = [c[j], c[i]];
  return c;
}
export function RowControls({ i, n, onMove, onRemove, label }: { i: number; n: number; onMove: (d: -1 | 1) => void; onRemove: () => void; label: string }) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button size="sm" variant="ghost" aria-label={`Move ${label} up`} disabled={i === 0} onClick={() => onMove(-1)}><ArrowUp className="h-4 w-4" aria-hidden /></Button>
      <Button size="sm" variant="ghost" aria-label={`Move ${label} down`} disabled={i === n - 1} onClick={() => onMove(1)}><ArrowDown className="h-4 w-4" aria-hidden /></Button>
      <Button size="sm" variant="ghost" aria-label={`Remove ${label}`} onClick={onRemove}><Trash2 className="h-4 w-4 text-error" aria-hidden /></Button>
    </div>
  );
}

/* ---------- Tags (array of short strings) ---------- */
function TagsInput({ id, value, onChange, placeholder, invalid }: { id: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string; invalid?: boolean }) {
  const [draft, setDraft] = useState('');
  const commit = (raw: string) => {
    const parts = raw.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length) onChange([...value, ...parts.filter((p) => !value.includes(p))]);
    setDraft('');
  };
  return (
    <div className={cx('rounded border bg-white p-1.5', invalid ? 'border-error' : 'border-line')}>
      {value.length > 0 && (
        <ul className="mb-1.5 flex flex-wrap gap-1.5">
          {value.map((t, i) => (
            <li key={`${t}-${i}`} className="inline-flex items-center gap-1 rounded bg-surface px-2 py-1 text-[13px]">
              {t}
              <button type="button" aria-label={`Remove ${t}`} className="rounded hover:bg-line" onClick={() => onChange(value.filter((_, k) => k !== i))}><X className="h-3.5 w-3.5" aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={id}
        value={draft}
        placeholder={placeholder || 'Type and press Enter'}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(draft); }
          if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => draft.trim() && commit(draft)}
        onPaste={(e) => {
          const t = e.clipboardData.getData('text');
          if (/[\n,]/.test(t)) { e.preventDefault(); commit(t); }
        }}
        className="w-full bg-transparent px-1.5 py-1 text-sm outline-none focus-visible:outline-none"
      />
    </div>
  );
}

/* ---------- Repeatable textareas ---------- */
function TextList({ id, label, value, onChange, rows = 2, addLabel }: { id: string; label: string; value: string[]; onChange: (v: string[]) => void; rows?: number; addLabel?: string }) {
  return (
    <div className="space-y-2">
      {value.map((t, i) => (
        <div key={i} className="flex items-start gap-2">
          <textarea
            id={i === 0 ? id : undefined}
            aria-label={`${label} ${i + 1}`}
            rows={rows}
            value={t}
            onChange={(e) => onChange(value.map((x, k) => (k === i ? e.target.value : x)))}
            className={cx(inputCls, 'border-line')}
          />
          <RowControls i={i} n={value.length} label={`${label} ${i + 1}`} onMove={(d) => onChange(move(value, i, d))} onRemove={() => onChange(value.filter((_, k) => k !== i))} />
        </div>
      ))}
      <Button size="sm" onClick={() => onChange([...value, ''])}><Plus className="h-4 w-4" aria-hidden /> {addLabel || 'Add item'}</Button>
    </div>
  );
}

/* ---------- Image / file ---------- */
export function ImageInput({ id, value, onChange, accept = 'image', cropPreview = false }: { id: string; value: ImageRef | null; onChange: (v: ImageRef | null) => void; accept?: 'image'; cropPreview?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded border border-line bg-white p-3">
      <div className="flex flex-wrap items-start gap-3">
        <div className="shrink-0">
          <div className={cx('flex items-center justify-center overflow-hidden rounded bg-surface', cropPreview ? 'aspect-[4/3] w-44' : 'h-24 w-36')}>
            {value?.url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={value.url} alt="" className={cx('h-full w-full', cropPreview ? 'object-cover' : 'object-contain')} />
              : <ImageIcon className="h-8 w-8 text-gray-light" aria-hidden />}
          </div>
          {cropPreview && value?.url && <p className="mt-1 w-44 text-[11px] leading-snug text-gray-mid">Preview of how it is cropped on project cards. Keep the main subject near the middle.</p>}
        </div>
        <div className="min-w-[200px] flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setOpen(true)}>{value?.url ? 'Replace image' : 'Choose image'}</Button>
            {value?.url && <Button size="sm" variant="ghost" onClick={() => onChange(null)}>Remove</Button>}
          </div>
          {value?.url && (
            <div>
              <label htmlFor={`${id}-alt`} className="mb-1 block text-xs font-semibold">Alt text</label>
              <input id={`${id}-alt`} className={cx(inputCls, 'border-line')} value={value.alt || ''} placeholder="Describe the image for people who cannot see it"
                onChange={(e) => onChange({ ...value, alt: e.target.value })} />
            </div>
          )}
        </div>
      </div>
      <MediaPicker open={open} accept={accept} onClose={() => setOpen(false)}
        onSelect={(m) => { onChange({ url: m.url, publicId: m.publicId, width: m.width, height: m.height, alt: value?.alt || m.alt || '' }); setOpen(false); }} />
    </div>
  );
}

/** A list of photographs: each with alt text, reorder and remove. The hero image is a separate field. */
export function ImagesInput({ id, value, onChange, max = 12, errors, path, altOptional = false, captioned = false }: { id: string; value: (ImageRef & { label?: string })[]; onChange: (v: ImageRef[]) => void; max?: number; errors?: Record<string, string>; path?: string; altOptional?: boolean; captioned?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-3">
      {value.length === 0 && <p className="text-gray-mid">No photos added yet.</p>}
      {value.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {value.map((img, i) => {
            const err = errors?.[`${path}.${i}`];
            return (
              <li key={`${img.publicId || img.url}-${i}`} className="rounded border border-line bg-white p-3">
                <div className="flex gap-3">
                  <div className="aspect-[4/3] w-28 shrink-0 overflow-hidden rounded bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`${id}-alt-${i}`} className="mb-1 block text-xs font-semibold">{altOptional ? 'Description (optional)' : 'Alt text'}</label>
                    <input id={`${id}-alt-${i}`} className={cx(inputCls, err ? 'border-red' : 'border-line')} value={img.alt || ''} aria-invalid={!!err} placeholder="Describe the photo"
                      onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))} />
                    {err && <p className="mt-1 text-xs text-red">{err}</p>}
                    {captioned && (
                      <>
                        <label htmlFor={`${id}-cap-${i}`} className="mb-1 mt-2 block text-xs font-semibold">Caption (shown on the site)</label>
                        <input id={`${id}-cap-${i}`} className={cx(inputCls, 'border-line')} value={img.label || ''} placeholder="Short title for this photo"
                          onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} />
                      </>
                    )}
                  </div>
                </div>
                <div className="mt-2 flex justify-end">
                  <RowControls i={i} n={value.length} label={`Photo ${i + 1}`} onMove={(d) => onChange(move(value, i, d))} onRemove={() => onChange(value.filter((_, k) => k !== i))} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" disabled={value.length >= max} onClick={() => setOpen(true)}><Plus className="h-4 w-4" aria-hidden /> Add photo</Button>
        <span className="text-xs text-gray-mid">{value.length} of {max}</span>
      </div>
      <MediaPicker open={open} accept="image" multiple title="Add photos from the media library" onClose={() => setOpen(false)}
        onSelectMany={(items) => {
          const room = Math.max(0, max - value.length);
          onChange([...value, ...items.slice(0, room).map((m) => ({ url: m.url, publicId: m.publicId, width: m.width, height: m.height, alt: m.alt || '' }))]);
          setOpen(false);
        }} />
    </div>
  );
}

export function FileInput({ id, value, onChange }: { id: string; value: FileRef | null; onChange: (v: FileRef | null) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded border border-line bg-white p-3">
      <div className="flex flex-wrap items-center gap-3">
        <FileText className="h-6 w-6 text-gray-mid" aria-hidden />
        <div className="min-w-[160px] flex-1">
          {value?.url ? (
            <>
              <a href={value.url} target="_blank" rel="noreferrer" className="font-semibold text-red hover:underline">{value.name || value.url}</a>
              <p className="text-xs text-gray-mid">{[value.mime, formatBytes(value.bytes)].filter(Boolean).join(' · ')}</p>
            </>
          ) : <p className="text-gray-mid">No file attached</p>}
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>{value?.url ? 'Replace file' : 'Choose file'}</Button>
        {value?.url && <Button size="sm" variant="ghost" onClick={() => onChange(null)}>Remove</Button>}
      </div>
      <MediaPicker open={open} accept="file" title="Choose a PDF or image" onClose={() => setOpen(false)}
        onSelect={(m) => { onChange({ url: m.url, publicId: m.publicId, name: m.name, bytes: m.bytes, mime: m.mime }); setOpen(false); }} />
    </div>
  );
}

/* ---------- Reference pickers ---------- */
const labelCache = new Map<string, Doc>();

function useResolved(resource: string, items: unknown[]) {
  const [, force] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const missing = items.filter((x): x is string => typeof x === 'string' && !labelCache.has(`${resource}:${x}`));
    if (!missing.length) return;
    Promise.all(missing.map((id) => api.get<Doc>(`/${resource}/${id}`).then((r) => labelCache.set(`${resource}:${id}`, r.data)).catch(() => undefined)))
      .then(() => { if (!cancelled) force((n) => n + 1); });
    return () => { cancelled = true; };
  }, [resource, items]);
  return (x: unknown) => (typeof x === 'string' ? (labelCache.get(`${resource}:${x}`) ? refLabel(resource, labelCache.get(`${resource}:${x}`)) : 'Loading…') : refLabel(resource, x));
}

function RefSearch({ id, resource, params, exclude, onPick }: { id: string; resource: string; params?: Record<string, string>; exclude: string[]; onPick: (d: Doc) => void }) {
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 250);
  const [results, setResults] = useState<Doc[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    api.get<Doc[]>(`/${resource}${qs({ all: 1, limit: 12, q: dq, ...params })}`)
      .then((r) => { if (!cancelled) setResults(r.data); })
      .catch(() => { if (!cancelled) setResults([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [dq, open, resource, params]);

  useEffect(() => {
    const out = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', out);
    return () => document.removeEventListener('mousedown', out);
  }, []);

  const shown = results.filter((r) => !exclude.includes(r._id));
  return (
    <div ref={box} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-gray-light" aria-hidden />
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          value={q}
          placeholder={`Search ${resource}…`}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
          className={cx(inputCls, 'border-line pl-8')}
        />
      </div>
      {open && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded border border-line bg-white shadow-md">
          {loading && <li className="px-3 py-2 text-gray-mid">Searching…</li>}
          {!loading && shown.length === 0 && <li className="px-3 py-2 text-gray-mid">No matches</li>}
          {shown.map((d) => (
            <li key={d._id} role="option" aria-selected={false}>
              <button type="button" className="block w-full px-3 py-2 text-left hover:bg-surface" onClick={() => { onPick(d); setQ(''); setOpen(false); }}>
                {refLabel(resource, d)}
                {d.status && d.status !== 'published' && <span className="ml-2 text-xs text-gray-mid">({d.status})</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RefsInput({ id, resource, params, value, onChange }: { id: string; resource: string; params?: Record<string, string>; value: unknown[]; onChange: (v: unknown[]) => void }) {
  const idOf = (x: unknown) => (typeof x === 'string' ? x : (x as Doc)?._id);
  const label = useResolved(resource, value);
  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((x, i) => (
            <li key={idOf(x) || i} className="inline-flex max-w-full items-center gap-1 rounded bg-white px-2 py-1 text-[13px] ring-1 ring-line">
              <span className="truncate">{label(x)}</span>
              <button type="button" aria-label={`Remove ${label(x)}`} className="rounded hover:bg-line" onClick={() => onChange(value.filter((_, k) => k !== i))}><X className="h-3.5 w-3.5" aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
      <RefSearch id={id} resource={resource} params={params} exclude={value.map((x) => idOf(x) as string)} onPick={(d) => onChange([...value, d])} />
    </div>
  );
}

/**
 * A list of linked records that can be managed in place: reorder, edit, publish or unpublish, remove from this list,
 * or delete the record itself. Used for the projects featured on the home page.
 */
function ManagedRefs({ id, resource, params, value, onChange, max }: { id: string; resource: string; params?: Record<string, string>; value: unknown[]; onChange: (v: unknown[]) => void; max?: number }) {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const idOf = (x: unknown) => (typeof x === 'string' ? x : (x as Doc)?._id);
  const ids = value.map(idOf).filter(Boolean) as string[];
  const [docs, setDocs] = useState<Record<string, Doc | null>>({});
  const [busy, setBusy] = useState('');

  useEffect(() => {
    const missing = ids.filter((i) => !(i in docs));
    if (!missing.length) return;
    let cancelled = false;
    Promise.all(missing.map((i) => api.get<Doc>(`/${resource}/${i}`).then((r) => [i, r.data] as const).catch(() => [i, null] as const)))
      .then((pairs) => { if (!cancelled) setDocs((d) => ({ ...d, ...Object.fromEntries(pairs) })); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(',')]);

  const setIds = (next: string[]) => onChange(next);

  async function setStatus(d: Doc, status: 'published' | 'draft') {
    setBusy(d._id);
    try {
      const { data } = await api.patch<Doc>(`/${resource}/${d._id}/status`, { status });
      setDocs((x) => ({ ...x, [d._id]: { ...d, status: data.status, publishedAt: data.publishedAt } }));
      toast('success', status === 'published' ? 'Published. The public site shows it after the next rebuild.' : 'Moved to draft. It leaves the public site after the next rebuild.');
    } catch (e) { toast('error', (e as Error).message); } finally { setBusy(''); }
  }

  async function destroy(d: Doc) {
    const name = refLabel(resource, d);
    const ok = await confirm({ title: 'Delete this project?', body: <p>&ldquo;{name}&rdquo; will be permanently deleted everywhere, not only from this list.</p>, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    setBusy(d._id);
    try {
      await api.del(`/${resource}/${d._id}`);
      setIds(ids.filter((i) => i !== d._id));
      toast('success', 'Deleted');
    } catch (e) { toast('error', (e as Error).message); } finally { setBusy(''); }
  }

  const full = max !== undefined && ids.length >= max;
  return (
    <div className="space-y-3">
      {ids.length === 0 && <p className="rounded border border-dashed border-line bg-white px-3 py-3 text-gray-mid">None chosen. The site uses its automatic selection.</p>}
      {ids.length > 0 && (
        <ol className="space-y-2">
          {ids.map((i, n) => {
            const d = docs[i];
            if (d === undefined) return <li key={i} className="skeleton h-16" aria-hidden />;
            if (d === null) {
              return (
                <li key={i} className="flex items-center justify-between gap-2 rounded border border-line bg-white px-3 py-2 text-gray-mid">
                  <span>This item no longer exists.</span>
                  <Button size="sm" variant="ghost" onClick={() => setIds(ids.filter((x) => x !== i))}>Remove</Button>
                </li>
              );
            }
            const img = (d as Doc & { heroImage?: ImageRef }).heroImage;
            const published = d.status === 'published';
            const name = refLabel(resource, d);
            return (
              <li key={i} className="rounded-xl border border-line bg-white p-3">
                <div className="flex gap-3">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded bg-surface">
                    {img?.url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={img.url} alt="" className="h-full w-full object-cover" />
                      : <span className="flex h-full items-center justify-center text-gray-light"><ImageIcon className="h-5 w-5" aria-hidden /></span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold uppercase tracking-wide text-gray-mid">{n === 0 ? 'Large card' : `Card ${n + 1}`}</p>
                    <p className="truncate font-semibold">{name}</p>
                    <div className="mt-1 flex items-center gap-2"><StatusBadge status={d.status} />{!published && <span className="text-xs text-gray-mid">Not on the public site until published</span>}</div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link href={`/${resource}/edit?id=${d._id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-semibold hover:bg-surface"><Pencil className="h-3.5 w-3.5" aria-hidden />Edit</Link>
                  {published
                    ? <Button size="sm" net disabled={busy === d._id || !isAdmin} title={isAdmin ? undefined : 'Only administrators can publish'} onClick={() => setStatus(d, 'draft')}><EyeOff className="h-3.5 w-3.5" aria-hidden />Unpublish</Button>
                    : <Button size="sm" variant="primary" net disabled={busy === d._id || !isAdmin} title={isAdmin ? undefined : 'Only administrators can publish'} onClick={() => setStatus(d, 'published')}><Eye className="h-3.5 w-3.5" aria-hidden />Publish</Button>}
                  <Button size="sm" disabled={n === 0} aria-label={`Move ${name} up`} onClick={() => setIds(move(ids, n, -1))}><ArrowUp className="h-3.5 w-3.5" aria-hidden /></Button>
                  <Button size="sm" disabled={n === ids.length - 1} aria-label={`Move ${name} down`} onClick={() => setIds(move(ids, n, 1))}><ArrowDown className="h-3.5 w-3.5" aria-hidden /></Button>
                  <Button size="sm" variant="ghost" onClick={() => setIds(ids.filter((x) => x !== i))}><X className="h-3.5 w-3.5" aria-hidden />Remove from home page</Button>
                  {isAdmin && <Button size="sm" variant="danger" disabled={busy === d._id} className="ml-auto" onClick={() => destroy(d)}><Trash2 className="h-3.5 w-3.5" aria-hidden />Delete project</Button>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {full
        ? <p className="text-xs text-gray-mid">The home page shows {max} projects. Remove one to add another.</p>
        : <RefSearch id={id} resource={resource} params={params} exclude={ids} onPick={(d) => { setDocs((x) => ({ ...x, [d._id]: d })); setIds([...ids, d._id]); }} />}
    </div>
  );
}

function RefInput({ id, resource, params, value, onChange }: { id: string; resource: string; params?: Record<string, string>; value: unknown; onChange: (v: unknown) => void }) {
  const label = useResolved(resource, value ? [value] : []);
  return (
    <div className="space-y-2">
      {value ? (
        <div className="flex items-center justify-between gap-2 rounded bg-white px-3 py-2 ring-1 ring-line">
          <span className="truncate font-semibold">{label(value)}</span>
          <Button size="sm" variant="ghost" onClick={() => onChange(null)}>Clear</Button>
        </div>
      ) : null}
      <RefSearch id={id} resource={resource} params={params} exclude={[]} onPick={(d) => onChange(d)} />
    </div>
  );
}

/* ---------- JSON ---------- */
function JsonInput({ id, value, onChange, invalid }: { id: string; value: string; onChange: (v: string) => void; invalid?: boolean }) {
  return <textarea id={id} rows={10} spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, 'font-mono text-[13px]', invalid ? 'border-error' : 'border-line')} />;
}

/* ---------- The recursive renderer ---------- */
export function FieldRenderer({
  field, value, onChange, path, errors, disabled,
}: {
  field: Field; value: any; onChange: (v: any) => void; path: string; errors: Record<string, string>; disabled?: boolean;
}) {
  const uid = useId();
  const id = `f-${uid}`;
  const error = errors[path];
  const describedBy = [field.hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  const shell = (children: React.ReactNode, inline?: boolean) => (
    <FieldShell id={id} label={field.label} hint={field.hint} error={error} required={field.required} inline={inline}>{children}</FieldShell>
  );
  const border = error ? 'border-error' : 'border-line';
  const common = { id, disabled, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy } as const;

  switch (field.kind) {
    case 'text': case 'url': case 'email':
      return shell(<input {...common} type={field.kind === 'text' ? 'text' : field.kind} value={value ?? ''} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, border)} />);
    case 'textarea':
      return shell(<textarea {...common} rows={field.rows || 4} value={value ?? ''} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, border)} />);
    case 'number':
      return shell(<input {...common} type="number" min={field.min} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, border, 'max-w-[200px]')} />);
    case 'date':
      return shell(<input {...common} type="date" value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, border, 'max-w-[220px]')} />);
    case 'datetime':
      return shell(<input {...common} type="datetime-local" value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, border, 'max-w-[260px]')} />);
    case 'boolean':
      return (
        <div>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input {...common} type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#aa1f29]" />
            <span className="text-[13px] font-semibold">{field.label}</span>
          </label>
          {field.hint && <p id={`${id}-hint`} className="ml-6 mt-0.5 text-xs text-gray-mid">{field.hint}</p>}
        </div>
      );
    case 'select':
      return shell(
        <select {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, border, 'max-w-sm')}>
          {(field.allowEmpty || !field.required) && <option value="">{field.allowEmpty ? 'None' : 'Select…'}</option>}
          {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>,
      );
    case 'tags':
      return shell(<TagsInput id={id} value={value || []} onChange={onChange} placeholder={field.placeholder} invalid={!!error} />);
    case 'textlist':
      return shell(<TextList id={id} label={field.label} value={value || []} onChange={onChange} rows={field.rows} addLabel={field.addLabel} />);
    case 'ref':
      return shell(<RefInput id={id} resource={field.resource} params={field.params} value={value} onChange={onChange} />);
    case 'refs':
      return shell(field.manage
        ? <ManagedRefs id={id} resource={field.resource} params={field.params} value={value || []} onChange={onChange} max={field.max} />
        : <RefsInput id={id} resource={field.resource} params={field.params} value={value || []} onChange={onChange} />);
    case 'image':
      return shell(<ImageInput id={id} value={value} onChange={onChange} cropPreview={field.cropPreview} />);
    case 'images':
      return shell(<ImagesInput id={id} value={value || []} onChange={onChange} max={field.max} errors={errors} path={path} altOptional={field.altOptional} captioned={field.captioned} />);
    case 'file':
      return shell(<FileInput id={id} value={value} onChange={onChange} />);
    case 'json':
      return shell(<JsonInput id={id} value={value ?? ''} onChange={onChange} invalid={!!error} />);
    case 'object':
      return (
        <fieldset className="rounded border border-line bg-white p-3">
          <legend className="px-1 text-[13px] font-semibold">{field.label}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {field.sub.map((s) => (
              <div key={s.name} className={cx(['textarea', 'textlist', 'image', 'images', 'file', 'refs', 'ref', 'tags', 'json', 'group'].includes(s.kind) && 'sm:col-span-2')}>
                <FieldRenderer field={s} value={value?.[s.name]} path={`${path}.${s.name}`} errors={errors} disabled={disabled}
                  onChange={(v) => onChange({ ...(value || {}), [s.name]: v })} />
              </div>
            ))}
          </div>
        </fieldset>
      );
    case 'group': {
      const items: any[] = value || [];
      const blank = () => Object.fromEntries(field.sub.map((s) => [s.name, s.kind === 'boolean' ? false : s.kind === 'tags' || s.kind === 'textlist' || s.kind === 'refs' ? [] : s.kind === 'image' || s.kind === 'file' || s.kind === 'ref' ? null : '']));
      return (
        <fieldset className="space-y-2">
          <legend className="mb-1 text-[13px] font-semibold">{field.label}</legend>
          {field.hint && <p className="-mt-1 mb-1 text-xs text-gray-mid">{field.hint}</p>}
          {items.length === 0 && <p className="rounded border border-dashed border-line bg-white px-3 py-3 text-gray-mid">None yet.</p>}
          {items.map((it, i) => (
            <div key={i} className="rounded border border-line bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-gray-mid">{field.itemName} {i + 1}</span>
                <RowControls i={i} n={items.length} label={`${field.itemName} ${i + 1}`} onMove={(d) => onChange(move(items, i, d))} onRemove={() => onChange(items.filter((_, k) => k !== i))} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {field.sub.map((s) => (
                  <div key={s.name} className={cx((s.kind === 'textarea' || s.kind === 'textlist' || s.kind === 'image' || s.kind === 'refs') && 'sm:col-span-2')}>
                    <FieldRenderer field={s} value={it[s.name]} path={`${path}.${i}.${s.name}`} errors={errors} disabled={disabled}
                      onChange={(v) => onChange(items.map((x, k) => (k === i ? { ...x, [s.name]: v } : x)))} />
                  </div>
                ))}
              </div>
            </div>
          ))}
          <Button size="sm" onClick={() => onChange([...items, blank()])}><Plus className="h-4 w-4" aria-hidden /> {field.addLabel}</Button>
        </fieldset>
      );
    }
  }
}
