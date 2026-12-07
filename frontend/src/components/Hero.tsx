'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cld, srcSet } from '@/lib/img';
import { cx } from '@/lib/utils';
import type { HeroSlide } from '@/lib/types';

interface HeroText { headline?: string; highlight?: string; subline?: string; ctaLabel?: string; ctaHref?: string }

/** Photo hero (video is supported by the data contract but the client uses photos here). */
export function Hero({ slides, intervalMs = 7000, text, tagline }: { slides: HeroSlide[]; intervalMs?: number; text: HeroText; tagline?: string }) {
  const list = slides.filter((s) => s?.src);
  const count = list.length;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false); // pointer or keyboard focus is inside the hero
  const [reduced, setReduced] = useState(false);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  const videos = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => { setReduced(mq.matches); setPlaying(!mq.matches && count > 1); };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [count]);

  const go = useCallback((i: number) => {
    if (!count) return;
    const n = (i + count) % count;
    setIndex(n);
    setLoaded((prev) => new Set(prev).add(n).add((n + 1) % count));
  }, [count]);

  useEffect(() => {
    if (count < 2) return;
    const t = setTimeout(() => setLoaded((p) => new Set(p).add(1)), 1500);
    return () => clearTimeout(t);
  }, [count]);

  // One pass through the photographs, then rest on the first. There are no on-screen controls, so the motion is
  // kept short, stops while the visitor hovers or focuses in the hero, and never runs under reduced motion.
  useEffect(() => {
    if (!playing || held || count < 2) return;
    const t = setTimeout(() => {
      if (index === count - 1) { go(0); setPlaying(false); } else go(index + 1);
    }, intervalMs);
    return () => clearTimeout(t);
  }, [playing, held, index, count, intervalMs, go]);

  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return;
      if (i === index && playing && !reduced) v.play().catch(() => undefined);
      else v.pause();
    });
  }, [index, playing, reduced]);

  const parts = text.highlight && text.headline?.includes(text.highlight) ? text.headline.split(text.highlight) : null;
  const ctaHref = text.ctaHref ? (text.ctaHref.endsWith('/') ? text.ctaHref : `${text.ctaHref}/`) : undefined;

  return (
    <section
      aria-label="Introduction"
      className="on-dark relative isolate overflow-hidden bg-ink-deep text-white"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="absolute inset-0 -z-10">
        {list.map((s, i) => {
          const active = i === index;
          const show = loaded.has(i);
          return (
            <div
              key={`${s.src}-${i}`}
              aria-hidden={!active}
              className={cx('absolute inset-0 transition-opacity duration-900ms ease-in-out', active ? 'opacity-100' : 'opacity-0')}
            >
              {show && s.type === 'video' && !(reduced && s.poster) ? (
                <video
                  ref={(el) => { videos.current[i] = el; }}
                  src={s.src}
                  poster={s.poster ? cld(s.poster, 1600) : undefined}
                  muted playsInline loop={count === 1}
                  preload={i === 0 ? 'auto' : 'metadata'}
                  onEnded={() => { if (count > 1) go(i + 1); }}
                  aria-label={s.alt}
                  className="h-full w-full object-cover"
                  style={{ objectPosition: s.position }}
                />
              ) : show ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cld(s.type === 'video' ? s.poster : s.src, 1920, 'c_limit')}
                  srcSet={srcSet(s.type === 'video' ? s.poster : s.src, [800, 1280, 1920, 2560], 'c_limit')}
                  sizes="100vw"
                  alt={s.alt ?? ''}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : undefined}
                  decoding="async"
                  className="h-full w-full object-cover"
                  style={{ objectPosition: s.position }}
                />
              ) : null}
            </div>
          );
        })}
        {/* Scrim: strongest behind the text (left), easing off to the right so the photograph stays clear.
            Even over a pure white photo, the text column reaches at least 0.6 darkness, enough for 4.5:1. */}
        <div className="absolute inset-0 bg-[rgba(22,22,22,0.4)]" aria-hidden="true" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(22,22,22,0.62)_0%,rgba(22,22,22,0.5)_42%,rgba(22,22,22,0)_78%)] max-md:bg-[linear-gradient(180deg,rgba(22,22,22,0.4)_0%,rgba(22,22,22,0.55)_55%,rgba(22,22,22,0.7)_100%)]" aria-hidden="true" />
      </div>

      <div className="container-page flex min-h-[calc(100svh-64px)] flex-col justify-end pb-22 pt-10 md:min-h-[calc(100svh-200px)] md:justify-center md:pb-20 md:pt-14">
        <div className="max-w-820px">
          {tagline && <p className="t-tagline mb-5 text-white/90">{tagline}</p>}
          <h1 className="t-hero text-balance">
            {parts ? (
              <>
                {parts[0]}
                <span className="accent-word">{text.highlight}</span>
                {parts.slice(1).join(text.highlight)}
              </>
            ) : (
              text.headline
            )}
          </h1>
          {text.subline && <p className="t-lead mt-5 max-w-2xl text-white/95 md:text-[18px]">{text.subline}</p>}
          {text.ctaLabel && ctaHref && (
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={ctaHref} data-magnetic className="btn btn-primary shadow-soft min-h-12! px-7! text-[15px]!">{text.ctaLabel}</Link>
            </div>
          )}
        </div>
      </div>

    </section>
  );
}
