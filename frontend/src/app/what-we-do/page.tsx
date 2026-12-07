import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHeader, Section } from '@/components/ui';
import { getCapabilities } from '@/lib/api';
import { iconFor } from '@/lib/icons';
import { pageMeta } from '@/lib/utils';

export const metadata = pageMeta({
  title: 'What we do',
  description: 'Six areas of work: programme management, technical advisory, monitoring evaluation and learning, research and evaluation, digital solutions, and capacity building.',
  path: '/what-we-do/',
});

export default async function WhatWeDoPage() {
  const caps = await getCapabilities();
  return (
    <>
      <PageHeader
        eyebrow="What we do"
        title="Six areas of work, one way of working"
        intro="We add evidence, systems and skills to what our partners’ teams already do, and leave that capacity behind when the work ends."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'What we do' }]}
      />
      <Section lg>
        <ol className="divide-y divide-line border-y border-line">
          {caps.map((c, i) => {
            const Icon = iconFor(c.icon);
            return (
              <li key={c._id}>
                <Link href={`/what-we-do/${c.slug}/`} className="row-link group grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 px-0 py-7 md:grid-cols-[64px_56px_1fr_32px] md:items-start md:gap-x-6 md:px-4">
                  <span className="row-num t-sub text-faint md:pt-1" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <Icon size={30} strokeWidth={1.5} className="text-brand md:mt-0.5" aria-hidden="true" />
                  <div className="col-span-2 md:col-span-1">
                    <h2 className="t-section group-hover:text-brand">{c.title}</h2>
                    {c.summary && <p className="t-lead mt-2 max-w-3xl text-muted">{c.summary}</p>}
                  </div>
                  <ArrowRight size={22} aria-hidden="true" className="row-arrow hidden text-brand md:block" />
                </Link>
              </li>
            );
          })}
        </ol>
      </Section>
    </>
  );
}
