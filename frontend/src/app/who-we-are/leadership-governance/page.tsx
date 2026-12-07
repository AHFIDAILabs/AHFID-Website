import { Users } from 'lucide-react';
import { EmptyState, PageHeader, Section, SectionHead } from '@/components/ui';
import { ProfileCard } from '@/components/cards';
import { getPeople } from '@/lib/api';
import { pageMeta, TIER_LABELS } from '@/lib/utils';

export const metadata = pageMeta({ title: 'Leadership and governance', description: 'The people who lead AHFID.', path: '/who-we-are/leadership-governance/' });

export default async function LeadershipPage() {
  const people = await getPeople();
  const groups = (['executive', 'board', 'advisory'] as const).map((tier) => ({ tier, items: people.filter((p) => p.tier === tier) }));
  const none = groups.every((g) => g.items.length === 0);
  return (
    <>
      <PageHeader eyebrow="Who we are" title="Leadership and governance" crumbs={[{ label: 'Home', href: '/' }, { label: 'Who we are', href: '/who-we-are/' }, { label: 'Leadership & governance' }]} />
      <Section lg>
        {none && <EmptyState icon={Users} title="Profiles are being prepared">Leadership and governance profiles will appear here.</EmptyState>}
        <div className="space-y-14">
          {groups.filter((g) => g.items.length).map((g) => (
            <div key={g.tier}>
              <SectionHead title={TIER_LABELS[g.tier]} />
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{g.items.map((p) => <li key={p._id}><ProfileCard person={p} /></li>)}</ul>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
