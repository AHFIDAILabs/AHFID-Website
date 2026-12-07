'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Award, Globe, Handshake, Lightbulb, Star, Users, type LucideIcon } from 'lucide-react';
import { cx } from '@/lib/utils';

export interface CoreValue { title: string; body?: string; icon?: string }

/**
 * Accent colours follow the printed core values banner (orange, teal, indigo, slate, crimson), deepened slightly so the
 * coloured headings keep 4.5:1 contrast on white. `tint` is the soft background used for the selected tile.
 */
const STYLE: Record<string, { color: string; tint: string; vivid: string; light: string; icon: LucideIcon }> = {
  collaboration: { color: '#B35A16', tint: '#FBEBDD', vivid: '#D4691C', light: '#F6AA6E', icon: Users },
  innovation: { color: '#1C7587', tint: '#DDF0F3', vivid: '#1692A8', light: '#72D3E3', icon: Lightbulb },
  inclusivity: { color: '#3646A0', tint: '#E3E6F6', vivid: '#6272E8', light: '#A0ABF7', icon: Globe },
  excellence: { color: '#4A4A7A', tint: '#E6E6F0', vivid: '#7777CE', light: '#BABAF0', icon: Award },
  integrity: { color: '#B0274A', tint: '#F8E1E6', vivid: '#E03B67', light: '#F78FAA', icon: Handshake },
};
const FALLBACK = { color: '#AA1F29', tint: '#F6E4E5', vivid: '#C8323C', light: '#F29AA0', icon: Star };
const styleFor = (title: string) => STYLE[title.trim().toLowerCase()] ?? FALLBACK;
/** Darker shade of a #rrggbb colour (k < 1), used for the extruded edge of each wedge. */
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const m = (v: number) => Math.round(v * k).toString(16).padStart(2, '0');
  return `#${m((n >> 16) & 255)}${m((n >> 8) & 255)}${m(n & 255)}`;
};
const vars = (st: { color: string; tint: string; light?: string }) => ({ ['--vc' as string]: st.color, ['--vt' as string]: st.tint, ['--vl' as string]: st.light ?? st.color }) as CSSProperties;

/* ---- Fan geometry (px), taken from the printed banner turned to landscape: hub at the left, a half-disc of five
   wedges around it, elbow connectors running right to statements that sit in three steps. ---- */
const W = 1120;
const H = 400;
const CX = 96;
const CY = 200;
const HUB_R = 52;
const ARC_R = 78;
const R1 = 64;
const R2 = 170;
const HALF = 14; // half-span of a wedge in degrees (28 degrees wide, 4 degrees of gap between wedges)
const ANGLES = [-64, -32, 0, 32, 64]; // top to bottom, 0 = pointing right
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
// Rounded to 0.1px: trig results differ in the last digits between Node and the browser, which breaks hydration.
const round1 = (n: number) => Math.round(n * 10) / 10;
const P = (r: number, a: number): [number, number] => [round1(CX + r * Math.cos(rad(a))), round1(CY + r * Math.sin(rad(a)))];
const f = (n: number) => n.toFixed(1);

/** Annular sector, inset by `i` px so a round-joined stroke of width 2i gives soft rounded corners. */
function wedgePath(a: number) {
  const i = 6;
  const r1 = R1 + i;
  const r2 = R2 - i;
  const a0a = a - HALF + deg(i / r1);
  const a1a = a + HALF - deg(i / r1);
  const a0b = a - HALF + deg(i / r2);
  const a1b = a + HALF - deg(i / r2);
  const [x1, y1] = P(r1, a0a);
  const [x2, y2] = P(r2, a0b);
  const [x3, y3] = P(r2, a1b);
  const [x4, y4] = P(r1, a1a);
  return `M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)} A${r2} ${r2} 0 0 1 ${f(x3)} ${f(y3)} L${f(x4)} ${f(y4)} A${r1} ${r1} 0 0 0 ${f(x1)} ${f(y1)}Z`;
}

/** Polyline with rounded corners. */
function roundedPath(pts: [number, number][], r = 14) {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let k = 1; k < pts.length - 1; k++) {
    const [px, py] = pts[k - 1];
    const [x, y] = pts[k];
    const [nx, ny] = pts[k + 1];
    const l1 = Math.hypot(x - px, y - py);
    const l2 = Math.hypot(nx - x, ny - y);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const ax = x - ((x - px) / l1) * rr, ay = y - ((y - py) / l1) * rr;
    const bx = x + ((nx - x) / l2) * rr, by = y + ((ny - y) / l2) * rr;
    d += ` L${f(ax)} ${f(ay)} Q${f(x)} ${f(y)} ${f(bx)} ${f(by)}`;
  }
  const last = pts[pts.length - 1];
  return d + ` L${f(last[0])} ${f(last[1])}`;
}

/** Statement cards (left, top, width) and the connector route for each wedge, top to bottom. */
const OUT = R2 + 4;
const S = ANGLES.map((a) => P(OUT, a));
const LAYOUT = [
  { card: { x: 316, y: 0, w: 270 }, line: [S[0], [316, S[0][1]]] as [number, number][] },
  { card: { x: 606, y: 0, w: 270 }, line: [S[1], [296, S[1][1]], [296, 180], [596, 180], [596, 140], [606, 140]] as [number, number][] },
  { card: { x: 896, y: 96, w: 224 }, line: [S[2], [896, S[2][1]]] as [number, number][] },
  { card: { x: 606, y: 230, w: 270 }, line: [S[3], [296, S[3][1]], [296, 220], [596, 220], [596, 260], [606, 260]] as [number, number][] },
  { card: { x: 316, y: 230, w: 270 }, line: [S[4], [316, S[4][1]]] as [number, number][] },
];
/** The banner reads Collaboration, Innovation, Inclusivity, Integrity, Excellence left to right; turned to landscape that is bottom to top. */
const ORDER = ['excellence', 'integrity', 'inclusivity', 'innovation', 'collaboration'];

/**
 * Horizontal, interactive core values infographic that follows the printed banner. On wide screens: the hub, a fan of
 * five wedge tiles around it, a dotted arc with nodes, elbow connectors and staggered statements. Hover, focus or tap
 * selects one. On smaller screens: a compact tab strip with a detail panel.
 */
export function CoreValues({ values, tone = 'light' }: { values: CoreValue[]; tone?: 'light' | 'dark' }) {
  const dark = tone === 'dark';
  const [active, setActive] = useState<number | null>(null);
  const [shown, setShown] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);
  const n = values.length;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(true); return; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setShown(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!n) return null;
  // The fan needs the five known values; with anything else fall back to the tab layout.
  const ordered = ORDER.map((k) => values.find((v) => v.title.trim().toLowerCase() === k));
  const fanReady = n === 5 && ordered.every(Boolean);
  if (!fanReady) return <CompactValues values={values} active={Math.min(active ?? 0, n - 1)} setActive={setActive} dark={dark} />;

  // Fan order is top to bottom; the compact tabs keep the CMS order. Keep one `active` value (a title).
  const activeTitle = active === null ? null : values[Math.min(active, n - 1)].title;
  return (
    <div ref={root}>
      <div className="hidden min-[1200px]:block"><FanValues items={ordered as CoreValue[]} activeTitle={activeTitle} onSelect={(t) => setActive(t === null ? null : values.findIndex((v) => v.title === t))} shown={shown} dark={dark} /></div>
      <div className="min-[1200px]:hidden"><CompactValues values={values} active={active ?? 0} setActive={setActive} dark={dark} /></div>
    </div>
  );
}

/* =============================== Wide screens: the fan =============================== */
function FanValues({ items, activeTitle, onSelect, shown, dark }: { items: CoreValue[]; activeTitle: string | null; onSelect: (title: string | null) => void; shown: boolean; dark: boolean }) {
  const face = (st: { color: string; vivid: string }) => (dark ? st.vivid : st.color);
  const ink = (st: { color: string; light: string }) => (dark ? st.light : st.color);
  const hits = useRef<(SVGGElement | null)[]>([]);
  const [reduced, setReduced] = useState(false);
  useEffect(() => { setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  const idx = activeTitle === null ? -1 : items.findIndex((v) => v.title === activeTitle);
  const cur = idx >= 0 ? styleFor(items[idx].title) : null;
  const curFace = cur ? face(cur) : null;

  const go = (i: number) => { const k = (i + 5) % 5; onSelect(items[k].title); hits.current[k]?.focus(); };
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(4); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(items[i].title); }
  };

  const nodes = [-48, -16, 16, 48];
  const [ax0, ay0] = P(ARC_R, -80);
  const [ax1, ay1] = P(ARC_R, 80);
  const arcD = `M${f(ax0)} ${f(ay0)} A${ARC_R} ${ARC_R} 0 0 1 ${f(ax1)} ${f(ay1)}`;
  // The selected wedge is drawn last so its raised edge and shadow fall over its neighbours.
  const drawOrder = [0, 1, 2, 3, 4].sort((p, q) => Number(p === idx) - Number(q === idx));

  return (
    <div
      className={cx('fan2 relative isolate mx-auto', shown && 'is-in', idx >= 0 && 'has-active')}
      style={{ width: W, height: H }}
      role="group"
      aria-label="Core values"
      onMouseLeave={() => onSelect(null)}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 overflow-visible">
        {/* Visual layer: raised wedges (not interactive) */}
        <g aria-hidden="true">
          {drawOrder.map((i) => {
            const v = items[i];
            const st = styleFor(v.title);
            const Icon = st.icon;
            const on = i === idx;
            const a = ANGLES[i];
            const d = wedgePath(a);
            const edge = shade(face(st), 0.62);
            const lift = on ? 16 : 0;
            const ex = on ? 12 : 6;
            const ey = on ? 15 : 8;
            const steps = on ? 6 : 3;
            const [ix, iy] = P((R1 + R2) / 2 + 6, a);
            return (
              <g
                key={v.title}
                className="fan2-wedge"
                style={{
                  translate: `${f(lift * Math.cos(rad(a)))}px ${f(lift * Math.sin(rad(a)))}px`,
                  transformOrigin: `${CX}px ${CY}px`,
                  ['--i' as string]: i,
                  ['--r' as string]: `${-18 - i * 6}deg`,
                  opacity: idx >= 0 && !on ? 0.72 : 1,
                } as CSSProperties}
              >
                <g className="fan2-float" style={{ ['--i' as string]: i } as CSSProperties}>
                  {/* ground shadow */}
                  <path d={d} transform={`translate(${ex + 6} ${ey + 16})`} fill={dark ? 'rgba(0,0,0,0.5)' : 'rgba(20,20,20,0.26)'} stroke={dark ? 'rgba(0,0,0,0.5)' : 'rgba(20,20,20,0.26)'} strokeWidth={12} strokeLinejoin="round" className="fan2-ground" />
                  {/* extruded edge */}
                  {Array.from({ length: steps }, (_, k) => (
                    <path key={k} d={d} transform={`translate(${f((ex * (k + 1)) / steps)} ${f((ey * (k + 1)) / steps)})`} fill={edge} stroke={edge} strokeWidth={12} strokeLinejoin="round" className="fan2-extrude" />
                  ))}
                  {/* face */}
                  <path d={d} fill={face(st)} stroke={face(st)} strokeWidth={12} strokeLinejoin="round" />
                  {/* bevel: a light edge along the top-left of the face */}
                  <path d={d} fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth={2} strokeLinejoin="round" transform="translate(-5 -5)" />
                  <Icon x={ix - 18} y={iy - 18} size={36} strokeWidth={1.7} color="#fff" className="fan2-glyph" />
                </g>
              </g>
            );
          })}
        </g>

        {/* Dotted arc with nodes, drawn across the wedges */}
        <g aria-hidden="true" className="pointer-events-none">
          <path d={arcD} fill="none" stroke="rgba(255,255,255,0.95)" strokeWidth={2.4} strokeDasharray="1 7" strokeLinecap="round" className="fan2-arc" />
          {nodes.map((a) => { const [x, y] = P(ARC_R, a); return <circle key={a} cx={x} cy={y} r={5.5} fill="#fff" stroke={dark ? '#2F2F2F' : '#464646'} strokeWidth={1.6} />; })}
          <circle cx={ax0} cy={ay0} r={6.5} fill="#E8913A" stroke="#fff" strokeWidth={2} />
          <circle cx={ax1} cy={ay1} r={6} fill="#fff" stroke="#464646" strokeWidth={1.6} />
          {!reduced && (
            <circle r={5} fill="#E8913A" stroke="#fff" strokeWidth={2} className="fan2-orbit">
              <animateMotion dur="7s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" path={arcD} />
            </circle>
          )}
        </g>

        {/* Elbow connectors, each with a pulse that travels from wedge to statement */}
        <g aria-hidden="true" className="pointer-events-none">
          {items.map((v, i) => {
            const st = styleFor(v.title);
            const on = i === idx;
            const d = roundedPath(LAYOUT[i].line);
            return (
              <g key={v.title} style={{ ['--i' as string]: i } as CSSProperties}>
                <path d={d} fill="none" stroke={ink(st)} strokeWidth={on ? 4.5 : 2.6} strokeLinecap="round" pathLength={1} className="fan2-line" style={{ filter: on ? `drop-shadow(0 0 6px ${ink(st)}99)` : undefined, transition: 'stroke-width 250ms ease' }} />
                {!reduced && <path d={d} fill="none" stroke={dark ? '#ffffff' : shade(st.color, 0.55)} strokeWidth={5} strokeLinecap="round" pathLength={1} className="fan2-pulse" />}
                <circle cx={LAYOUT[i].line[LAYOUT[i].line.length - 1][0]} cy={LAYOUT[i].line[LAYOUT[i].line.length - 1][1]} r={on ? 5.5 : 4} fill={ink(st)} className="fan2-end" style={{ transition: 'r 250ms ease' }} />
              </g>
            );
          })}
        </g>

        {/* Interaction layer: transparent hit shapes in a fixed order, so hover and keyboard stay stable */}
        {items.map((v, i) => (
          <g
            key={v.title}
            ref={(el) => { hits.current[i] = el; }}
            role="button"
            tabIndex={0}
            aria-label={v.title}
            aria-pressed={i === idx}
            aria-describedby={`fan2-text-${i}`}
            className="fan2-hit cursor-pointer"
            onMouseEnter={() => onSelect(v.title)}
            onFocus={() => onSelect(v.title)}
            onBlur={() => onSelect(null)}
            onClick={() => onSelect(v.title)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <path d={wedgePath(ANGLES[i])} fill="transparent" stroke="transparent" strokeWidth={14} strokeLinejoin="round" pointerEvents="all" />
          </g>
        ))}
      </svg>

      {/* Hub */}
      <div
        aria-hidden="true"
        className="fan2-hub absolute flex items-center justify-center rounded-full text-center"
        style={{ left: CX - HUB_R, top: CY - HUB_R, width: HUB_R * 2, height: HUB_R * 2, background: dark ? '#fff' : '#2F2F2F', boxShadow: dark ? `0 18px 40px rgba(0,0,0,0.55), 0 0 0 4px ${curFace ?? 'rgba(255,255,255,0.35)'}, 0 0 0 8px rgba(255,255,255,0.12)` : `0 18px 36px rgba(20,20,20,0.34), 0 0 0 4px ${curFace ?? 'rgba(255,255,255,0.9)'}, 0 0 0 7px #fff`, transition: 'box-shadow 300ms ease' }}
      >
        <span className={cx('leading-[1.05]', dark ? 'text-ink' : 'text-white')}>
          <span className="block text-[21px] font-extrabold">Core</span>
          <span className={cx('block text-[19px] font-light', dark ? 'text-ink/75' : 'text-white/85')}>Values</span>
        </span>
      </div>

      {/* Statements */}
      {items.map((v, i) => {
        const st = styleFor(v.title);
        const on = i === idx;
        const c = LAYOUT[i].card;
        return (
          <div
            key={v.title}
            id={`fan2-text-${i}`}
            onMouseEnter={() => onSelect(v.title)}
            className={cx('fan2-card spot-card absolute rounded-lg p-2.5 transition-[background-color,box-shadow,transform,border-color] duration-300', on ? 'bg-white shadow-card' : 'bg-transparent')}
            style={{ left: c.x, top: c.y, width: c.w, borderLeft: `4px solid ${on ? face(st) : 'transparent'}`, transform: on ? 'translateX(5px)' : 'none', ['--i' as string]: i } as CSSProperties}
          >
            <h3 className="text-[17px] font-extrabold leading-tight" style={{ color: on ? st.color : ink(st) }}>{v.title}</h3>
            {v.body && <p lang="en" className={cx('mt-1.5 hyphens-auto text-justify text-[12.5px] leading-[1.45]', on || !dark ? 'text-ink' : 'text-white/85')} style={{ ['hyphenateLimitChars' as string]: '8 4 4' } as CSSProperties}>{v.body}</p>}
          </div>
        );
      })}
    </div>
  );
}

/* ============================ Tablets and phones: tabs + panel ============================ */
function CompactValues({ values, active, setActive, dark = false }: { values: CoreValue[]; active: number; setActive: (i: number) => void; dark?: boolean }) {
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const n = values.length;
  if (!n) return null;
  const current = values[active];
  const cur = styleFor(current.title);

  const move = (i: number, focus = true) => {
    const next = (i + n) % n;
    setActive(next);
    if (focus) tabs.current[next]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(active + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(active - 1); }
    else if (e.key === 'Home') { e.preventDefault(); move(0); }
    else if (e.key === 'End') { e.preventDefault(); move(n - 1); }
  };

  return (
    <div className="min-w-0">
      <div className="-mx-4 overflow-x-auto px-4 pb-3 md:mx-0 md:px-0 [scrollbar-width:thin]">
        <div role="tablist" aria-label="Core values" onKeyDown={onKey} className="relative grid min-w-max auto-cols-[118px] grid-flow-col md:min-w-0 md:auto-cols-fr">
          {values.map((v, i) => {
            const st = styleFor(v.title);
            const Icon = st.icon;
            const on = i === active;
            return (
              <button
                key={v.title}
                ref={(el) => { tabs.current[i] = el; }}
                type="button"
                role="tab"
                id={`value-tab-${i}`}
                aria-selected={on}
                aria-controls="value-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => move(i, false)}
                className="value-tab flex flex-col items-center gap-2.5 px-2 pb-4 pt-1 text-center"
                style={vars(st)}
              >
                <span className={cx('value-icon flex h-[68px] w-[68px] items-center justify-center rounded-2xl', on && 'is-on')}>
                  <Icon size={30} strokeWidth={1.6} aria-hidden="true" style={{ color: st.color }} />
                </span>
                <span className={cx('text-[14px] font-semibold leading-tight transition-colors duration-200', on ? (dark ? 'text-[var(--vl)]' : 'text-[var(--vc)]') : dark ? 'text-white/85' : 'text-ink')}>{v.title}</span>
              </button>
            );
          })}
          <span aria-hidden="true" className={cx('absolute inset-x-0 bottom-0 h-[2px]', dark ? 'bg-white/20' : 'bg-line')} />
          <span aria-hidden="true" className="value-indicator absolute bottom-0 left-0 h-[3px] rounded-full" style={{ width: `${100 / n}%`, transform: `translateX(${active * 100}%)`, background: dark ? cur.light : cur.color }} />
        </div>
      </div>
      <div role="tabpanel" id="value-panel" aria-labelledby={`value-tab-${active}`} className="mt-5 rounded-lg bg-white p-5 shadow-soft md:p-6" style={{ borderLeft: `4px solid ${cur.color}` }}>
        <div key={active} className="fade-swap">
          <h3 className="text-[20px] font-extrabold leading-tight" style={{ color: cur.color }}>{current.title}</h3>
          {current.body && <p lang="en" className="mt-2 max-w-3xl hyphens-auto text-justify text-[15px] leading-relaxed text-ink md:text-[16px]">{current.body}</p>}
        </div>
      </div>
    </div>
  );
}
