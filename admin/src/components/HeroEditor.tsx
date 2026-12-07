'use client';

import { useId, useState } from 'react';
import { ChevronLeft, ChevronRight, Film, Plus } from 'lucide-react';
import { MediaPicker } from './MediaPicker';
import { RowControls, inputCls } from './form/fields';
import { Button, cx } from './ui/ui';

export interface Slide {
  type: 'image' | 'video';
  src: string;
  poster?: string;
  alt: string;
  position?: string;
}
export interface HeroValue {
  slides: Slide[];
  intervalMs: number;
}

export const DEFAULT_INTERVAL = 7000;

function parsePos(p?: string): [number, number] {
  const m = (p || '').match(/(-?\d+(?:\.\d+)?)%\s+(-?\d+(?:\.\d+)?)%/);
  return m ? [Math.round(Number(m[1])), Math.round(Number(m[2]))] : [50, 50];
}

function move<T>(arr: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const c = [...arr];
  [c[i], c[j]] = [c[j], c[i]];
  return c;
}

function SlideMedia({ s, className }: { s: Slide; className?: string }) {
  const style = { objectPosition: s.position || '50% 50%' };
  if (!s.src) {
    return <div className={cx('flex items-center justify-center bg-line text-gray-mid', className)}>No media chosen</div>;
  }
  if (s.type === 'video') {
    return <video key={s.src} src={s.src} poster={s.poster || undefined} muted loop autoPlay playsInline preload="metadata" aria-label={s.alt || 'Video slide preview'} className={cx('object-cover', className)} style={style} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={s.src} alt={s.alt || ''} className={cx('object-cover', className)} style={style} />;
}

export function validateHero(h: HeroValue): Record<string, string> {
  const errors: Record<string, string> = {};
  h.slides.forEach((s, i) => {
    if (!s.src.trim()) errors[`hero.slides.${i}.src`] = 'Choose a file or paste a link';
    else if (!/^(https?:\/\/|\/)/i.test(s.src.trim())) errors[`hero.slides.${i}.src`] = 'Use a full link starting with https://';
    if (s.type === 'image' && !s.alt.trim()) errors[`hero.slides.${i}.alt`] = 'Describe the image for people who cannot see it';
  });
  if (!(h.intervalMs >= 3000)) errors['hero.intervalMs'] = 'Use at least 3 seconds';
  return errors;
}

export function HeroEditor({
  value, onChange, errors,
}: {
  value: HeroValue; onChange: (v: HeroValue) => void; errors: Record<string, string>;
}) {
  const uid = useId();
  const [active, setActive] = useState(0);
  const [picker, setPicker] = useState<{ index: number; target: 'src' | 'poster' } | null>(null);
  const slides = value.slides;
  const current = slides[Math.min(active, slides.length - 1)];
  const setSlides = (s: Slide[]) => onChange({ ...value, slides: s });
  const patch = (i: number, p: Partial<Slide>) => setSlides(slides.map((s, k) => (k === i ? { ...s, ...p } : s)));
  const pickerSlide = picker ? slides[picker.index] : null;

  return (
    <section className="card p-4 sm:p-5" aria-labelledby={`${uid}-h`}>
      <h2 id={`${uid}-h`} className="text-base font-bold">Hero slides</h2>
      <p className="mt-0.5 text-gray-mid">Background images and videos shown behind the home page headline, in this order. Use real AHFID photography and footage.</p>

      {/* Live preview */}
      <div className="mt-4">
        <div className="relative aspect-[16/7] max-w-3xl overflow-hidden rounded border border-line bg-charcoal">
          {current ? <SlideMedia s={current} className="h-full w-full" /> : <div className="flex h-full items-center justify-center text-white/80">No slides. The hero will show the plain brand background.</div>}
          <div className="absolute inset-0 bg-charcoal/35" aria-hidden />
          <p className="absolute bottom-3 left-4 right-4 text-lg font-extrabold text-white sm:text-2xl">Headline text sits over the slide</p>
          {slides.length > 1 && (
            <div className="absolute right-2 top-2 flex items-center gap-1 rounded bg-white/90 px-1 py-0.5">
              <button type="button" aria-label="Previous slide" className="rounded p-1 hover:bg-line" onClick={() => setActive((active - 1 + slides.length) % slides.length)}><ChevronLeft className="h-4 w-4" aria-hidden /></button>
              <span className="px-1 text-xs font-semibold" aria-live="polite">Slide {Math.min(active, slides.length - 1) + 1} of {slides.length}</span>
              <button type="button" aria-label="Next slide" className="rounded p-1 hover:bg-line" onClick={() => setActive((active + 1) % slides.length)}><ChevronRight className="h-4 w-4" aria-hidden /></button>
            </div>
          )}
        </div>
        <p className="mt-1 text-xs text-gray-mid">Preview only. The darkening layer and text are approximate.</p>
      </div>

      <div className="mt-4 max-w-xs">
        <label htmlFor={`${uid}-int`} className="mb-1 block text-[13px] font-semibold">Seconds each slide stays on screen</label>
        <input id={`${uid}-int`} type="number" min={3} step={1} className={cx(inputCls, errors['hero.intervalMs'] ? 'border-error' : 'border-line', 'max-w-[140px]')}
          value={Number.isFinite(value.intervalMs) ? Math.round(value.intervalMs / 1000) : ''}
          onChange={(e) => onChange({ ...value, intervalMs: e.target.value === '' ? NaN : Number(e.target.value) * 1000 })} />
        {errors['hero.intervalMs'] && <p role="alert" className="mt-1 text-xs font-semibold text-error">{errors['hero.intervalMs']}</p>}
      </div>

      <ol className="mt-5 space-y-3">
        {slides.map((s, i) => {
          const [px, py] = parsePos(s.position);
          const srcErr = errors[`hero.slides.${i}.src`];
          const altErr = errors[`hero.slides.${i}.alt`];
          return (
            <li key={i} className="rounded border border-line bg-surface p-3" onFocus={() => setActive(i)}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-gray-mid">Slide {i + 1}</h3>
                <RowControls i={i} n={slides.length} label={`slide ${i + 1}`}
                  onMove={(d) => { setSlides(move(slides, i, d)); setActive(i + d); }}
                  onRemove={() => { setSlides(slides.filter((_, k) => k !== i)); setActive(0); }} />
              </div>
              <div className="grid gap-4 md:grid-cols-[180px_1fr]">
                <div>
                  <SlideMedia s={s} className="aspect-video w-full rounded border border-line" />
                </div>
                <div className="space-y-3">
                  <fieldset>
                    <legend className="mb-1 text-[13px] font-semibold">Type</legend>
                    <div className="flex gap-4">
                      {(['image', 'video'] as const).map((t) => (
                        <label key={t} className="inline-flex cursor-pointer items-center gap-1.5">
                          <input type="radio" name={`${uid}-type-${i}`} checked={s.type === t} onChange={() => patch(i, { type: t })} className="accent-[#aa1f29]" />
                          {t === 'image' ? 'Image' : 'Video'}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <div>
                    <label htmlFor={`${uid}-src-${i}`} className="mb-1 block text-[13px] font-semibold">{s.type === 'video' ? 'Video file or link' : 'Image file or link'}</label>
                    <div className="flex flex-wrap gap-2">
                      <input id={`${uid}-src-${i}`} className={cx(inputCls, srcErr ? 'border-error' : 'border-line', 'min-w-[220px] flex-1')} value={s.src} placeholder="https://…" onChange={(e) => patch(i, { src: e.target.value })} aria-invalid={srcErr ? true : undefined} />
                      <Button onClick={() => setPicker({ index: i, target: 'src' })}>{s.type === 'video' ? <Film className="h-4 w-4" aria-hidden /> : null} Choose or upload</Button>
                    </div>
                    {s.type === 'video' && <p className="mt-1 text-xs text-gray-mid">MP4 or WebM, up to 100 MB. Keep clips short and without sound. A poster image shows while the video loads.</p>}
                    {srcErr && <p role="alert" className="mt-1 text-xs font-semibold text-error">{srcErr}</p>}
                  </div>

                  {s.type === 'video' && (
                    <div>
                      <label htmlFor={`${uid}-poster-${i}`} className="mb-1 block text-[13px] font-semibold">Poster image</label>
                      <div className="flex flex-wrap gap-2">
                        <input id={`${uid}-poster-${i}`} className={cx(inputCls, 'min-w-[220px] flex-1 border-line')} value={s.poster || ''} placeholder="https://…" onChange={(e) => patch(i, { poster: e.target.value })} />
                        <Button onClick={() => setPicker({ index: i, target: 'poster' })}>Choose image</Button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor={`${uid}-alt-${i}`} className="mb-1 block text-[13px] font-semibold">{s.type === 'video' ? 'Description' : 'Alt text'}{s.type === 'image' && <span className="text-red" aria-hidden> *</span>}</label>
                    <input id={`${uid}-alt-${i}`} className={cx(inputCls, altErr ? 'border-error' : 'border-line')} value={s.alt} placeholder="What the image or clip shows" onChange={(e) => patch(i, { alt: e.target.value })} aria-invalid={altErr ? true : undefined} />
                    {altErr && <p role="alert" className="mt-1 text-xs font-semibold text-error">{altErr}</p>}
                  </div>

                  <fieldset>
                    <legend className="mb-1 text-[13px] font-semibold">Focal point</legend>
                    <p className="mb-1 text-xs text-gray-mid">The part of the picture that stays visible when it is cropped on narrow screens.</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs">Horizontal: {px}%
                        <input type="range" min={0} max={100} value={px} className="mt-1 block w-full accent-[#aa1f29]" onChange={(e) => patch(i, { position: `${e.target.value}% ${py}%` })} />
                      </label>
                      <label className="block text-xs">Vertical: {py}%
                        <input type="range" min={0} max={100} value={py} className="mt-1 block w-full accent-[#aa1f29]" onChange={(e) => patch(i, { position: `${px}% ${e.target.value}%` })} />
                      </label>
                    </div>
                  </fieldset>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {slides.length === 0 && <p className="mt-4 rounded border border-dashed border-line px-3 py-4 text-gray-mid">No slides yet.</p>}

      <div className="mt-4">
        <Button onClick={() => { setSlides([...slides, { type: 'image', src: '', alt: '', position: '50% 50%' }]); setActive(slides.length); }}>
          <Plus className="h-4 w-4" aria-hidden /> Add a slide
        </Button>
      </div>

      <MediaPicker
        open={!!picker}
        accept={picker?.target === 'poster' ? 'image' : pickerSlide?.type === 'video' ? 'video' : 'image'}
        title={picker?.target === 'poster' ? 'Choose a poster image' : pickerSlide?.type === 'video' ? 'Choose or upload a video' : 'Choose or upload an image'}
        onClose={() => setPicker(null)}
        onSelect={(m) => {
          if (!picker) return;
          if (picker.target === 'poster') patch(picker.index, { poster: m.url });
          else patch(picker.index, { src: m.url, alt: slides[picker.index].alt || m.alt || '' });
          setPicker(null);
        }}
      />
    </section>
  );
}
