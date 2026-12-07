import Link from 'next/link';
import { PageHeader, Section, SectionHead } from '@/components/ui';
import { ProfileCard } from '@/components/cards';
import { getPeople } from '@/lib/api';
import { pageMeta, TIER_LABELS, TIER_SLUGS } from '@/lib/utils';

export const metadata = pageMeta({ title: 'People', description: 'The leadership, technical experts and associates behind AHFID’s work.', path: '/people/' });

const ORDER = ['executive', 'board', 'technical', 'research', 'associate', 'advisory'];

export default async function PeoplePage() {
  const people = await getPeople();
  const groups = ORDER.map((tier) => ({ tier, items: people.filter((p) => p.tier === tier) })).filter((g) => g.items.length);
  return (
    <>
      <PageHeader eyebrow="People" title="The people behind the work" intro="A multidisciplinary team in public health, social science, gender, statistics and data science, supported by associate experts engaged project by project." crumbs={[{ label: 'Home', href: '/' }, { label: 'People' }]} />
      <Section lg>
        <nav aria-label="People groups" className="scroll-x -mx-4 mb-10 flex gap-2 px-4 md:mx-0 md:flex-wrap md:px-0">
          {groups.map((g) => (
            <Link key={g.tier} href={`/people/${TIER_SLUGS[g.tier]}/`} className="inline-flex min-h-11 flex-none items-center rounded-full border border-[#b9b5b1] px-4 text-[14px] font-semibold hover:border-brand hover:text-brand">{TIER_LABELS[g.tier]}</Link>
          ))}
        </nav>
        <div className="space-y-14">
          {groups.map((g) => (
            <div key={g.tier}>
              <SectionHead title={TIER_LABELS[g.tier]} intro={`${g.items.length} ${g.items.length === 1 ? 'person' : 'people'}`} />
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{g.items.map((p) => <li key={p._id}><ProfileCard person={p} /></li>)}</ul>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
