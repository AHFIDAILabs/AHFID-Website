import type { Publication } from '@/lib/types';
import { libraryStats } from '@/lib/library';
import { Breadcrumbs, Eyebrow, HeroBand } from './ui';

/** Dark charcoal band for the Knowledge Hub: kicker, title, one-line intro and chips computed from the live data. */
export function LibraryHero({ eyebrow, title, intro, pubs, crumbs }: {
  eyebrow: string; title: string; intro: string; pubs: Publication[]; crumbs: { label: string; href?: string }[];
}) {
  const s = libraryStats(pubs);
  const chips = [
    { n: s.documents, one: 'Document', many: 'Documents' },
    { n: s.types, one: 'Type', many: 'Types' },
    ...(s.years ? [{ n: s.years, one: 'Year', many: 'Years' }] : []),
  ];
  return (
    <HeroBand>
      <Breadcrumbs items={crumbs} />
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="t-page mt-4 max-w-4xl text-balance">{title}</h1>
      <p className="t-lead mt-5 max-w-3xl text-muted">{intro}</p>
      {s.documents > 0 && (
        <ul className="mt-8 flex flex-wrap gap-3" aria-label="Library summary">
          {chips.map((c) => (
            <li key={c.one} className="rounded-lg border border-white/30 px-4 py-2.5 text-[14px]">
              <span className="text-[18px] font-extrabold text-white">{c.n}</span>{' '}
              <span className="text-white/85">{c.n === 1 ? c.one : c.many}</span>
            </li>
          ))}
        </ul>
      )}
    </HeroBand>
  );
}
