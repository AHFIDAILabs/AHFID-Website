'use client';

import { useEffect, useRef, useState } from 'react';
import { cld } from '@/lib/img';
import { cx } from '@/lib/utils';

const DWELL_MS = 7000;

/**
 * Photographs behind the call to action banner. They cross-fade slowly, one at a time, and are masked so they are
 * strongest at the right and fade out towards the text on the left (towards the top on phones). Decorative only.
 * The change stops while the banner is off screen and for people who prefer reduced motion (the first photo stays).
 */
export function CtaBackdrop({ images }: { images: { url: string; alt?: string }[] }) {
  const root = useRef<HTMLDivElement | null>(null);
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const n = images.length;

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const el = root.current;
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return; }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (n < 2 || reduced || !visible) return;
    const t = setTimeout(() => setI((x) => (x + 1) % n), DWELL_MS);
    return () => clearTimeout(t);
  }, [i, n, reduced, visible]);

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[100%] md:inset-y-0 md:left-auto md:right-0 md:h-auto md:w-[72%]">
      <div className="cta-photos absolute inset-0">
        {images.map((img, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={img.url}
            src={cld(img.url, 1400)}
            alt=""
            loading={k === 0 ? 'eager' : 'lazy'}
            decoding="async"
            className={cx('cta-photo absolute inset-0 h-full w-full object-cover object-right', k === i && 'is-on', k === i && !reduced && 'is-moving')}
          />
        ))}
      </div>
    </div>
  );
}
