'use client';

import { useId, useState } from 'react';
import { AlertTriangle, Image as ImageIcon, Images, Plus } from 'lucide-react';
import { MediaPicker } from './MediaPicker';
import { RowControls, inputCls } from './form/fields';
import { Button, cx } from './ui/ui';

export interface GalleryItem {
  src: string;
  alt: string;
  caption: string;
  // Any other keys already stored on an item are carried through untouched.
  [key: string]: unknown;
}
export interface GalleryValue {
  eyebrow: string;
  heading: string;
  /** Only used by the dedicated Gallery page. */
  intro: string;
  items: GalleryItem[];
}

export const EMPTY_GALLERY: GalleryValue = { eyebrow: '', heading: '', intro: '', items: [] };

export function toGalleryValue(raw: unknown): GalleryValue {
  const g = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const items = Array.isArray(g.items) ? g.items : [];
  return {
    eyebrow: typeof g.eyebrow === 'string' ? g.eyebrow : '',
    heading: typeof g.heading === 'string' ? g.heading : '',
    intro: typeof g.intro === 'string' ? g.intro : '',
    items: items.map((i) => {
      const it = (i && typeof i === 'object' ? i : {}) as Record<string, unknown>;
      return { ...it, src: typeof it.src === 'string' ? it.src : '', alt: typeof it.alt === 'string' ? it.alt : '', caption: typeof it.caption === 'string' ? it.caption : '' };
    }),
  };
}

export function validateGallery(g: GalleryValue): Record<string, string> {
  const errors: Record<string, string> = {};
  g.items.forEach((it, i) => {
    if (!it.src.trim()) errors[`gallery.items.${i}.src`] = 'Choose an image or paste a link';
    else if (!/^(https?:\/\/|\/)/i.test(it.src.trim())) errors[`gallery.items.${i}.src`] = 'Use a full link starting with https://';
    if (!it.alt.trim()) errors[`gallery.items.${i}.alt`] = 'Add alt text describing the image';
  });
  return errors;
}

function move<T>(arr: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const c = [...arr];
  [c[i], c[j]] = [c[j], c[i]];
  return c;
}

export function GalleryEditor({
  value, onChange, errors, withIntro = false, title = 'Photo gallery', description = 'The pictures shown in the gallery section of the home page, in this order. Use real AHFID photography.',
}: {
  value: GalleryValue; onChange: (v: GalleryValue) => void; errors: Record<string, string>;
  /** Show the intro paragraph field (the Gallery page has one; the Home gallery does not). */
  withIntro?: boolean; title?: string; description?: string;
}) {
  const uid = useId();
  const [pickOne, setPickOne] = useState<number | null>(null);
  const [pickMany, setPickMany] = useState(false);
  const items = value.items;
  const setItems = (next: GalleryItem[]) => onChange({ ...value, items: next });
  const patch = (i: number, p: Partial<GalleryItem>) => setItems(items.map((it, k) => (k === i ? { ...it, ...p } : it)));
  const emptyAlt = items.filter((it) => !it.alt.trim()).length;

  return (
    <section className="card p-4 sm:p-5" aria-labelledby={`${uid}-h`}>
      <h2 id={`${uid}-h`} className="text-base font-bold">{title}</h2>
      <p className="mt-0.5 text-gray-mid">{description}</p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-eb`} className="mb-1 block text-[13px] font-semibold">Small heading</label>
          <input id={`${uid}-eb`} className={cx(inputCls, 'border-line')} value={value.eyebrow} onChange={(e) => onChange({ ...value, eyebrow: e.target.value })} />
        </div>
        <div>
          <label htmlFor={`${uid}-hd`} className="mb-1 block text-[13px] font-semibold">Heading</label>
          <input id={`${uid}-hd`} className={cx(inputCls, 'border-line')} value={value.heading} onChange={(e) => onChange({ ...value, heading: e.target.value })} />
        </div>
        {withIntro && (
          <div className="sm:col-span-2">
            <label htmlFor={`${uid}-in`} className="mb-1 block text-[13px] font-semibold">Introduction</label>
            <textarea id={`${uid}-in`} rows={3} className={cx(inputCls, 'border-line')} value={value.intro} onChange={(e) => onChange({ ...value, intro: e.target.value })} />
          </div>
        )}
      </div>

      {emptyAlt > 0 && (
        <p role="status" className="mt-4 flex items-start gap-2 rounded border-l-4 border-warning bg-[#fbf1e0] px-3 py-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          <span>{emptyAlt} {emptyAlt === 1 ? 'picture has' : 'pictures have'} no alt text. Add a short description of each one before saving.</span>
        </p>
      )}

      <ol className="mt-4 space-y-3">
        {items.map((it, i) => {
          const srcErr = errors[`gallery.items.${i}.src`];
          const altErr = errors[`gallery.items.${i}.alt`];
          const altMissing = !it.alt.trim();
          return (
            <li key={i} className="rounded border border-line bg-surface p-3">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-gray-mid">Picture {i + 1}</h3>
                <RowControls i={i} n={items.length} label={`picture ${i + 1}`} onMove={(d) => setItems(move(items, i, d))} onRemove={() => setItems(items.filter((_, k) => k !== i))} />
              </div>
              <div className="grid gap-4 md:grid-cols-[160px_1fr]">
                <div className="flex h-28 items-center justify-center overflow-hidden rounded border border-line bg-white">
                  {it.src
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={it.src} alt={it.alt} className="h-full w-full object-cover" />
                    : <ImageIcon className="h-8 w-8 text-gray-light" aria-hidden />}
                </div>
                <div className="space-y-3">
                  <div>
                    <label htmlFor={`${uid}-src-${i}`} className="mb-1 block text-[13px] font-semibold">Image file or link</label>
                    <div className="flex flex-wrap gap-2">
                      <input id={`${uid}-src-${i}`} className={cx(inputCls, srcErr ? 'border-error' : 'border-line', 'min-w-[220px] flex-1')} value={it.src} placeholder="https://…" onChange={(e) => patch(i, { src: e.target.value })} aria-invalid={srcErr ? true : undefined} />
                      <Button net={false} onClick={() => setPickOne(i)}>Choose or upload</Button>
                    </div>
                    {srcErr && <p role="alert" className="mt-1 text-xs font-semibold text-error">{srcErr}</p>}
                  </div>
                  <div>
                    <label htmlFor={`${uid}-alt-${i}`} className="mb-1 block text-[13px] font-semibold">Alt text<span className="text-red" aria-hidden> *</span><span className="sr-only"> (required)</span></label>
                    <input id={`${uid}-alt-${i}`} className={cx(inputCls, altErr ? 'border-error' : altMissing ? 'border-warning' : 'border-line')} value={it.alt} placeholder="What the picture shows" onChange={(e) => patch(i, { alt: e.target.value })} aria-invalid={altErr ? true : undefined} aria-describedby={altMissing ? `${uid}-altw-${i}` : undefined} />
                    {altMissing && <p id={`${uid}-altw-${i}`} className={cx('mt-1 text-xs font-semibold', altErr ? 'text-error' : 'text-[#7a4a06]')} role={altErr ? 'alert' : undefined}>{altErr || 'Alt text is empty. People using screen readers will not know what this picture shows.'}</p>}
                  </div>
                  <div>
                    <label htmlFor={`${uid}-cap-${i}`} className="mb-1 block text-[13px] font-semibold">Caption</label>
                    <input id={`${uid}-cap-${i}`} className={cx(inputCls, 'border-line')} value={it.caption} placeholder="Optional. Shown under the picture" onChange={(e) => patch(i, { caption: e.target.value })} />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {items.length === 0 && <p className="mt-4 rounded border border-dashed border-line px-3 py-4 text-gray-mid">No pictures yet.</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button net={false} onClick={() => setPickMany(true)}><Images className="h-4 w-4" aria-hidden /> Add pictures from the library</Button>
        <Button net={false} onClick={() => setItems([...items, { src: '', alt: '', caption: '' }])}><Plus className="h-4 w-4" aria-hidden /> Add a blank picture</Button>
      </div>

      <MediaPicker open={pickOne !== null} accept="image" title="Choose or upload an image" onClose={() => setPickOne(null)}
        onSelect={(m) => { if (pickOne !== null) patch(pickOne, { src: m.url, alt: items[pickOne].alt || m.alt || '' }); setPickOne(null); }} />
      <MediaPicker open={pickMany} multiple accept="image" onClose={() => setPickMany(false)}
        onSelectMany={(list) => { setItems([...items, ...list.map((m) => ({ src: m.url, alt: m.alt || '', caption: '' }))]); setPickMany(false); }} />
    </section>
  );
}
