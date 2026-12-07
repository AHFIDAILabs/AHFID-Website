import Link from 'next/link';
import { cld, srcSet } from '@/lib/img';
import { cx, TIER_LABELS } from '@/lib/utils';
import type { Person } from '@/lib/types';
import { Tag } from './ui';

const RED = '#AA1F29';
const RED_MID = '#BA4B53';
const CHARCOAL = '#464646';
const SURFACE = '#F7F6F4';
const RAY = '#F0EDE9'; // a slightly darker surface tone

type Shape = { t: 'rect' | 'frame'; x: number; y: number; w: number; h: number; c: string; o: number };

/** Right-edge column of rectilinear blocks (squares, L-shapes, bars) that echo the AHFID emblem's block letterforms. */
const COLUMN: Shape[] = [
  { t: 'frame', x: 342, y: 26, w: 42, h: 42, c: RED_MID, o: 0.5 },
  { t: 'rect', x: 340, y: 86, w: 52, h: 12, c: CHARCOAL, o: 0.16 },
  { t: 'rect', x: 340, y: 114, w: 14, h: 46, c: RED, o: 0.26 },
  { t: 'rect', x: 340, y: 146, w: 40, h: 14, c: RED, o: 0.26 },
  { t: 'rect', x: 352, y: 180, w: 32, h: 32, c: RED_MID, o: 0.3 },
  { t: 'rect', x: 360, y: 188, w: 16, h: 16, c: SURFACE, o: 1 },
  { t: 'rect', x: 362, y: 230, w: 14, h: 76, c: CHARCOAL, o: 0.14 },
  { t: 'rect', x: 340, y: 324, w: 18, h: 18, c: RED, o: 0.24 },
  { t: 'rect', x: 366, y: 324, w: 18, h: 18, c: CHARCOAL, o: 0.12 },
  { t: 'frame', x: 342, y: 358, w: 42, h: 24, c: CHARCOAL, o: 0.22 },
  { t: 'rect', x: 340, y: 398, w: 30, h: 12, c: RED_MID, o: 0.32 },
  { t: 'rect', x: 352, y: 426, w: 30, h: 30, c: RED, o: 0.18 },
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Wedge-shaped rays radiating from the head position, starting a little way out so the centre stays calm. Flat fills only. */
function rays(cx0: number, cy0: number): string[] {
  const out: string[] = [];
  const R = 800;
  const r0 = 90;
  for (let k = 0; k < 16; k++) {
    const a = (k * 22.5 * Math.PI) / 180;
    const half = (4.5 * Math.PI) / 180;
    const pt = (ang: number, r: number) => `${(cx0 + r * Math.cos(ang)).toFixed(1)},${(cy0 + r * Math.sin(ang)).toFixed(1)}`;
    out.push(`${pt(a - half * 0.55, r0)} ${pt(a - half, R)} ${pt(a + half, R)} ${pt(a + half * 0.55, r0)}`);
  }
  return out;
}

export function Backdrop({ seed, calm }: { seed: string; calm?: boolean }) {
  const v = hash(seed) % 3;
  const cx0 = [180, 165, 195][v];
  const cy0 = [215, 205, 225][v];
  const flip = v === 1;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
      <rect width="400" height="500" fill={SURFACE} />
      {!calm && rays(cx0, cy0).map((pts, i) => <polygon key={i} points={pts} fill={RAY} />)}
      <g transform={flip ? 'translate(0 500) scale(1 -1)' : undefined}>
        {COLUMN.map((s, i) =>
          s.t === 'frame' ? (
            <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} fill="none" stroke={s.c} strokeWidth={6} opacity={s.o} />
          ) : (
            <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} fill={s.c} opacity={s.o} />
          ),
        )}
      </g>
    </svg>
  );
}

function initialsOf(name: string) {
  const parts = name.replace(/^(Dr\.?|Prof\.?)\s+/i, '').split(/\s+/);
  return `${parts[0]?.[0] ?? ''}${parts.length > 1 ? parts[parts.length - 1][0] : ''}`.toUpperCase();
}

/**
 * Portrait on the AHFID backdrop (about 4:5, 8px radius).
 *  - transparent cut-out (PNG): bottom-aligned, object-contain, so the backdrop shows around it
 *  - opaque photo: object-cover inside a thin inset so the backdrop still frames it
 *  - no portrait: a large faint monogram on the backdrop
 */
export function PortraitTile({ person, priority, className }: { person: Pick<Person, 'name' | 'slug' | 'portrait'>; priority?: boolean; className?: string }) {
  const url = person.portrait?.url;
  const cutout = !!url && /\.png(\?|$)/i.test(url);
  return (
    <div className={cx('relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-surface', className)} style={{ containerType: 'inline-size' }}>
      <Backdrop seed={person.slug || person.name} calm={!url} />
      {url ? (
        cutout ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cld(url, 640)} srcSet={srcSet(url, [320, 640, 960])} sizes="(min-width:1024px) 280px, 50vw" width={person.portrait?.width || 800} height={person.portrait?.height || 1000} alt={person.portrait?.alt || person.name} loading={priority ? 'eager' : 'lazy'} decoding="async" className="absolute inset-x-0 bottom-0 h-[94%] w-full object-contain object-bottom" />
        ) : (
          <div className="absolute inset-3 overflow-hidden rounded">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cld(url, 640)} srcSet={srcSet(url, [320, 640, 960])} sizes="(min-width:1024px) 260px, 50vw" width={person.portrait?.width || 800} height={person.portrait?.height || 1000} alt={person.portrait?.alt || person.name} loading={priority ? 'eager' : 'lazy'} decoding="async" className="h-full w-full object-cover object-top" />
          </div>
        )
      ) : (
        // No portrait: a monogram in a charcoal disc, sized to the tile and kept left of the block column. Never a fake photo.
        <span aria-hidden="true" className="absolute flex select-none items-center justify-center rounded-full bg-ink font-extrabold leading-none tracking-tight text-white" style={{ width: '46cqw', height: '46cqw', left: '18cqw', top: '24cqw', fontSize: '15cqw' }}>{initialsOf(person.name)}</span>
      )}
    </div>
  );
}

/** Card: portrait tile, then name (700), role in gray-mid and one expertise tag in red. The whole card is the profile link. */
export function PersonTile({ person, priority }: { person: Person; priority?: boolean }) {
  return (
    <article className="lift group relative rounded-lg bg-white shadow-soft">
      <PortraitTile person={person} priority={priority} className="rounded-b-none" />
      <div className="p-5">
        <h3 className="text-[18px] font-bold leading-snug tracking-tight">
          <Link href={`/people/${person.slug}/`} className="group-hover:text-brand after:absolute after:inset-0 after:content-[''] focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-brand">{person.name}</Link>
        </h3>
        {person.role && <p className="mt-1 text-[14px] text-muted">{person.role}</p>}
        {person.expertise?.[0] ? <div className="mt-3"><Tag tone="brand">{person.expertise[0]}</Tag></div> : <p className="mt-3 text-[13px] font-semibold text-brand">{TIER_LABELS[person.tier]}</p>}
      </div>
    </article>
  );
}
