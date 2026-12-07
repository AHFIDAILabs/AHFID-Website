'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Quote } from 'lucide-react';
import { Picture } from '@/components/ui';
import { cx } from '@/lib/utils';
import type { Testimonial } from '@/lib/types';

const DWELL_MS = 5500;

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');

/**
 * Testimonials as postcards: picture on one side, message and signature on the other. Cards slide across (two at a time
 * on wide screens, one on phones) and loop without a visible jump. The slide show moves by itself; it stops while the
 * pointer or keyboard focus is on it, while it is off screen, when paused, and for people who prefer reduced motion.
 * The photograph is the person's own portrait from the CMS; until one is added the card shows their initials.
 */
export function Testimonials({ items }: { items: Testimonial[] }) {
  const n = items.length;
  const root = useRef<HTMLDivElement | null>(null);
  const [i, setI] = useState(0); // position on the looping track
  const [anim, setAnim] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const el = root.current;
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return; }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const moves = n > 1;
  const autoplay = moves && !reduced;
  const running = autoplay && !paused && !hover && !focus && visible && anim;

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setI((x) => x + 1), DWELL_MS);
    return () => clearTimeout(t);
  }, [running, i]);

  if (!n) return null;

  // The track holds the list two or three times, so there is always a card to slide in; jumping back by one list length is invisible.
  const copies = n >= 4 ? 2 : 3;
  const track = Array.from({ length: copies }, (_, c) => items.map((t, k) => ({ t, k, c }))).flat();
  const nextFrame = (fn: () => void) => requestAnimationFrame(() => requestAnimationFrame(fn));

  const next = () => setI((x) => x + 1);
  const prev = () => {
    if (i > 0) { setI(i - 1); return; }
    setAnim(false); setI(n);
    nextFrame(() => { setAnim(true); setI(n - 1); });
  };
  const settle = () => {
    if (i >= n) { setAnim(false); setI(i - n); nextFrame(() => setAnim(true)); }
  };
  const here = i % n;

  const btn = 'flex h-10 w-10 items-center justify-center rounded-full border border-[#b9b5b1] bg-white text-ink transition-colors hover:border-brand hover:text-brand';

  return (
    <div
      ref={root}
      data-testimonials
      role="region"
      aria-roledescription="carousel"
      aria-label="Testimonials"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(false); }}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="t-eyebrow">Testimonials</p>
          <h2 className="mt-3 text-balance text-[26px] font-extrabold leading-[1.15] tracking-[-0.02em] md:text-[32px]">What they say about us</h2>
        </div>
        {moves && (
          <div className="flex items-center gap-2">
            {autoplay && (
              <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Resume automatic sliding' : 'Pause automatic sliding'} className="mr-1 flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-brand">
                {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
              </button>
            )}
            <button type="button" onClick={prev} aria-label="Previous testimonial" className={btn}><ChevronLeft size={20} aria-hidden="true" /></button>
            <button type="button" onClick={next} aria-label="Next testimonial" className={btn}><ChevronRight size={20} aria-hidden="true" /></button>
          </div>
        )}
      </div>

      <div
        className="tm-view mt-7 overflow-hidden py-2 [--gap:16px] [--pv:1] md:[--gap:24px] lg:[--pv:2]"
        aria-live={running ? 'off' : 'polite'}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (moves && Math.abs(dx) > 50) (dx < 0 ? next : prev)();
        }}
      >
        <div
          className={cx('tm-track', !anim && 'no-anim')}
          style={{ ['--i' as string]: i } as React.CSSProperties}
          onTransitionEnd={(e) => { if (e.target === e.currentTarget) settle(); }}
        >
          {track.map(({ t, k, c }) => (
            <figure
              key={`${c}-${t._id}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${k + 1} of ${n}`}
              aria-hidden={c > 0}
              className="tm-card group flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-soft min-[520px]:flex-row"
            >
              {/* Picture side */}
              <div className="relative h-28 flex-none min-[520px]:h-auto min-[520px]:w-[34%]">
                {t.portrait?.url ? (
                  <div className="absolute inset-0"><Picture img={t.portrait} alt={`Portrait of ${t.author}`} sizes="(min-width:768px) 220px, 100vw" widths={[240, 480, 720]} /></div>
                ) : (
                  <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-[#f6e4e5]">
                    <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-brand/25 bg-white/70 text-[28px] font-extrabold text-brand">{initials(t.author)}</span>
                  </div>
                )}
              </div>
              {/* Message side */}
              <div className="flex min-w-0 flex-1 flex-col p-5 min-[520px]:p-6">
                <blockquote className="text-[14.5px] leading-[1.65] text-ink">
                  {/* the stamp: the text wraps around it */}
                  <span aria-hidden="true" className="float-right mb-1 ml-3 flex h-11 w-9 items-center justify-center rounded-[3px] border-2 border-dashed border-brand/40 text-brand/60"><Quote size={16} strokeWidth={2} /></span>
                  {t.quote}
                </blockquote>
                <figcaption className="mt-auto pt-5">
                  <span aria-hidden="true" className="mb-3 block h-px w-full bg-line" />
                  <span className="block text-[15px] font-extrabold leading-tight">{t.author}</span>
                  {(t.role || t.organisation) && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{[t.role, t.organisation].filter(Boolean).join(', ')}</span>}
                </figcaption>
              </div>
            </figure>
          ))}
        </div>
      </div>

      {moves && (
        <div className="mt-5 flex justify-center gap-2" role="group" aria-label="Choose a testimonial">
          {items.map((t, k) => (
            <button key={t._id} type="button" onClick={() => setI(k)} aria-label={`Show testimonial ${k + 1} of ${n}, ${t.author}`} aria-current={k === here} className="flex h-6 items-center px-0.5">
              <span className={cx('block h-2 rounded-full transition-all duration-300', k === here ? 'w-6 bg-brand' : 'w-2 bg-[#b9b5b1] hover:bg-brand/60')} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
