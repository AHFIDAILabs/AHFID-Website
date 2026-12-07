import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cld } from '@/lib/img';
import { cx } from '@/lib/utils';
import type { Partner } from '@/lib/types';

export const PARTNER_TIERS: { kind: Partner['kind']; title: string }[] = [
  { kind: 'client', title: 'Clients and implementing partners' },
  { kind: 'funder', title: 'Funders of programmes we supported' },
  { kind: 'programme', title: 'Programme and research partners' },
  { kind: 'ecosystem', title: 'Ecosystem and networks' },
];

/**
 * One uniform white tile per partner. Logos sit on white (so transparent logos read correctly), unfiltered.
 * No logo: the partner's name as text, never a made-up mark. A partner with a URL is a real link in a new tab.
 */
export function PartnerTile({ partner }: { partner: Partner }) {
  const inner = partner.logo?.url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={cld(partner.logo.url, 420)}
      width={partner.logo.width || 240}
      height={partner.logo.height || 100}
      alt={partner.url ? '' : partner.name}
      loading="lazy"
      decoding="async"
      className="max-h-full max-w-full object-contain"
    />
  ) : (
    <span className="line-clamp-4 text-center text-[15px] font-semibold leading-snug text-ink">{partner.name}</span>
  );
  const cls = cx(
    'flex h-[122px] w-[190px] items-center justify-center rounded-lg border border-line bg-white p-3 text-ink',
    partner.url && 'lift',
  );
  if (partner.url) {
    return (
      <a href={partner.url} target="_blank" rel="noopener noreferrer" className={cls} aria-label={`${partner.name} (opens in a new tab)`}>
        {inner}
      </a>
    );
  }
  return <div className={cls}>{inner}</div>;
}

function TileRow({ partners }: { partners: Partner[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-6">
      {partners.map((p) => <li key={p._id}><PartnerTile partner={p} /></li>)}
    </ul>
  );
}

/** Full wall: tiers stacked, centred headings, hidden when empty. Used on Our Partners. */
export function PartnerWall({ partners }: { partners: Partner[] }) {
  const tiers = PARTNER_TIERS.map((t) => ({ ...t, items: partners.filter((p) => p.kind === t.kind) })).filter((t) => t.items.length);
  if (!tiers.length) return null;
  return (
    <div className="space-y-16">
      {tiers.map((t) => (
        <section key={t.kind} aria-labelledby={`tier-${t.kind}`}>
          <h2 id={`tier-${t.kind}`} className="mb-8 text-center text-[24px] font-extrabold leading-tight tracking-tight text-white md:text-[30px]">{t.title}</h2>
          <TileRow partners={t.items} />
        </section>
      ))}
    </div>
  );
}

/** Compact version for the home page: partners with logos first, padded with name tiles up to a minimum of 12. */
export function PartnerWallCompact({ partners, max = 15, min = 12 }: { partners: Partner[]; max?: number; min?: number }) {
  const rank: Record<string, number> = { funder: 0, client: 1, programme: 2, ecosystem: 3 };
  const sorted = [...partners].sort((a, b) => (rank[a.kind] ?? 9) - (rank[b.kind] ?? 9) || (a.order ?? 0) - (b.order ?? 0));
  const withLogo = sorted.filter((p) => p.logo?.url);
  const without = sorted.filter((p) => !p.logo?.url);
  const picked = [...withLogo.slice(0, max)];
  for (const p of without) { if (picked.length >= Math.max(min, Math.min(max, withLogo.length))) break; picked.push(p); }
  if (!picked.length) return null;
  return (
    <div>
      <TileRow partners={picked} />
      <p className="mt-10 text-center">
        <Link href="/who-we-are/our-partners/" className="btn btn-ghost-light !min-h-12 !px-7 !text-[16px]">
          All partners<ArrowRight size={16} aria-hidden="true" />
        </Link>
      </p>
    </div>
  );
}
