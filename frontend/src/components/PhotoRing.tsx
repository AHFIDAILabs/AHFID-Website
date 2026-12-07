'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cld } from '@/lib/img';
import { cx } from '@/lib/utils';

export interface RingPhoto { src: string; alt: string; label?: string }

/* A donut of real photographs. Six segments sit on a ring (a quarter-turn off the axes, so they read as diagonals); the
   hole shows the caption of the photo in focus. Geometry is in SVG units and rounded so server and client agree. */
const S = 600;
const C = S / 2;
const R1 = 150;
const R2 = 262;
const HALF = 28; // each segment spans 56 degrees, leaving a 4 degree gap
const INSET = 6; // path inset; a round-joined stroke of 2 x INSET restores the true outline with soft corners
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const round1 = (n: number) => Math.round(n * 10) / 10;
const P = (r: number, a: number): [number, number] => [round1(C + r * Math.cos(rad(a))), round1(C + r * Math.sin(rad(a)))];
const f = (n: number) => n.toFixed(1);

function segmentPath(a: number) {
  const r1 = R1 + INSET;
  const r2 = R2 - INSET;
  const [x1, y1] = P(r1, a - HALF + deg(INSET / r1));
  const [x2, y2] = P(r2, a - HALF + deg(INSET / r2));
  const [x3, y3] = P(r2, a + HALF - deg(INSET / r2));
  const [x4, y4] = P(r1, a + HALF - deg(INSET / r1));
  return `M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)} A${r2} ${r2} 0 0 1 ${f(x3)} ${f(y3)} L${f(x4)} ${f(y4)} A${r1} ${r1} 0 0 0 ${f(x1)} ${f(y1)}Z`;
}

/** Bounding box of a segment, so each photo can be fitted to just the area it fills. */
function segmentBox(a: number) {
  const pts: [number, number][] = [];
  for (let d = a - HALF; d <= a + HALF + 0.01; d += 4) pts.push(P(R1, d), P(R2, d));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.floor(Math.min(...xs)) - 2;
  const y = Math.floor(Math.min(...ys)) - 2;
  return { x, y, w: Math.ceil(Math.max(...xs)) + 2 - x, h: Math.ceil(Math.max(...ys)) + 2 - y };
}

const ANGLES = [-120, -60, 0, 60, 120, 180];

export function PhotoRing({ photos, kicker = 'AI in Health Summit 2026' }: { photos: RingPhoto[]; kicker?: string }) {
  const items = photos.slice(0, 6);
  const root = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [auto, setAuto] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const r = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReduced(r);
    const el = root.current;
    if (!el) return;
    if (!('IntersectionObserver' in window) || r) { setShown(true); return; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setShown(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The spotlight moves round the ring by itself until someone points at or focuses a photo.
  useEffect(() => {
    if (!shown || reduced || hover !== null || items.length === 0) return;
    const t = setInterval(() => setAuto((a) => (a + 1) % items.length), 3400);
    return () => clearInterval(t);
  }, [shown, reduced, hover, items.length]);

  if (items.length < 3) return null;
  const active = hover ?? (shown && !reduced ? auto : null);
  const cur = active !== null ? items[active] : null;

  return (
    <div ref={root} className={cx('photo-ring relative mx-auto aspect-square w-full max-w-[540px]', shown && 'is-in')} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${S} ${S}`} className="absolute inset-0 h-full w-full overflow-visible" role="group" aria-label="Photographs from the AI in Health Summit 2026">
        <defs>
          {items.map((_, i) => (
            <mask key={i} id={`ring-mask-${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width={S} height={S}>
              <path d={segmentPath(ANGLES[i])} fill="#fff" stroke="#fff" strokeWidth={INSET * 2} strokeLinejoin="round" />
            </mask>
          ))}
        </defs>

        {/* Outer dotted ring with a slow red marker */}
        <g aria-hidden="true" className="ring-orbit" style={{ transformOrigin: `${C}px ${C}px` }}>
          <circle cx={C} cy={C} r={R2 + 22} fill="none" stroke="#464646" strokeOpacity={0.4} strokeWidth={2} strokeDasharray="1 9" strokeLinecap="round" />
          <circle cx={C} cy={C - R2 - 22} r={6} fill="#AA1F29" />
        </g>
        <circle cx={C} cy={C} r={R1 - 16} fill="none" stroke="#AA1F29" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="2 8" strokeLinecap="round" aria-hidden="true" />

        {items.map((p, i) => {
          const a = ANGLES[i];
          const on = i === active;
          const box = segmentBox(a);
          const d = segmentPath(a);
          const push = on ? 16 : 0;
          return (
            <g
              key={p.src}
              className="ring-seg"
              style={{
                transformOrigin: `${C}px ${C}px`,
                translate: `${f(push * Math.cos(rad(a)))}px ${f(push * Math.sin(rad(a)))}px`,
                opacity: active !== null && !on ? 0.62 : 1,
                ['--i' as string]: i,
              } as CSSProperties}
            >
              <g className="ring-shadow">
                {/* red edge, shown on the photo in focus */}
                <path d={d} fill="#AA1F29" stroke="#AA1F29" strokeWidth={INSET * 2 + 5} strokeLinejoin="round" style={{ opacity: on ? 1 : 0, transition: 'opacity 250ms ease' }} />
                <g mask={`url(#ring-mask-${i})`}>
                  <image
                    href={cld(p.src, 640)}
                    x={box.x}
                    y={box.y}
                    width={box.w}
                    height={box.h}
                    preserveAspectRatio="xMidYMid slice"
                    className="ring-photo"
                    style={{ ['--i' as string]: i } as CSSProperties}
                  />
                </g>
              </g>
              {/* hit area and keyboard focus target */}
              <g
                role="button"
                tabIndex={0}
                aria-label={p.label ? `${p.label}. ${p.alt}` : p.alt}
                aria-pressed={on}
                className="ring-hit cursor-pointer"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={() => setHover(i)}
              >
                <path d={d} fill="transparent" stroke="transparent" strokeWidth={INSET * 2} strokeLinejoin="round" pointerEvents="all" />
              </g>
            </g>
          );
        })}
      </svg>

      {/* The hole: caption of the photo in focus */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 flex aspect-square w-[43%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white p-3 text-center shadow-soft">
        <div key={active ?? 'idle'} className="fade-swap">
          <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-brand sm:text-[11px]">{cur ? kicker : 'In pictures'}</p>
          <p className="mt-1.5 text-[12px] font-extrabold leading-snug text-ink sm:text-[15px]">{cur ? (cur.label || cur.alt) : kicker}</p>
        </div>
      </div>
    </div>
  );
}
