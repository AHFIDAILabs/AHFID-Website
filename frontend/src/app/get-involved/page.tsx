import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHeader, Section } from '@/components/ui';
import { GET_INVOLVED } from '@/lib/content';
import { pageMeta } from '@/lib/utils';

export const metadata = pageMeta({ title: 'Get involved', description: 'Partner with AHFID, collaborate on research, find careers and consultancy opportunities, or get in touch.', path: '/get-involved/' });

const EXTRA = [{ slug: 'careers', title: 'Careers', kicker: 'Open vacancies', lead: 'Open roles at AHFID, and how to get in touch if none match.' }];

export default function GetInvolvedPage() {
  const items = [GET_INVOLVED[0], EXTRA[0], GET_INVOLVED[2], GET_INVOLVED[1], GET_INVOLVED[3]];
  return (
    <>
      <PageHeader eyebrow="Get involved" title="Work with us" intro="Choose the route that fits what you are looking for." crumbs={[{ label: 'Home', href: '/' }, { label: 'Get involved' }]} />
      <Section lg>
        <ul className="divide-y divide-line border-y border-line">
          {items.map((i) => (
            <li key={i.slug}>
              <Link href={`/get-involved/${i.slug}/`} className="row-link group grid gap-2 py-7 md:grid-cols-[1fr_2fr_32px] md:items-center md:gap-8 md:px-4">
                <div><p className="t-eyebrow mb-1">{i.kicker}</p><h2 className="t-section group-hover:text-brand">{i.title}</h2></div>
                <p className="text-muted">{i.lead}</p>
                <ArrowRight size={22} aria-hidden="true" className="row-arrow hidden text-brand md:block" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
