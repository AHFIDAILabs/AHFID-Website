import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Section, SectionHead } from '@/components/ui';
import { Library } from '@/components/Library';
import { LibraryHero } from '@/components/LibraryHero';
import { ProgrammeCard } from '@/components/cards';
import { getPage, getProgrammes, getPublications } from '@/lib/api';
import { GALLERY_LINK } from '@/lib/nav';
import { HUB_SECTIONS, pageMeta } from '@/lib/utils';

export const metadata = pageMeta({
  title: 'Knowledge hub',
  description: 'Research publications, technical reports, policy briefs, articles, news, events and programmes from AHFID and AI4SID.',
  path: '/knowledge-hub/',
});

export default async function KnowledgeHubPage() {
  const [pubs, programmes, galleryPage] = await Promise.all([getPublications(), getProgrammes(), getPage('gallery')]);
  const hubProgrammes = programmes.filter((p) => p.section === 'knowledge-hub');
  const hasGallery = Array.isArray(galleryPage?.content?.items) && galleryPage.content.items.length > 0;
  const browse = [
    ...HUB_SECTIONS.map((s) => ({ label: s.label, href: `/knowledge-hub/${s.slug}/`, blurb: s.blurb })),
    { label: 'Programmes', href: '/knowledge-hub/programmes/', blurb: 'Fellowships, convenings and networks.' },
    ...(hasGallery ? [{ label: GALLERY_LINK.label, href: GALLERY_LINK.href, blurb: 'Photographs from the AI in Health Summit.' }] : []),
  ];
  return (
    <>
      <LibraryHero
        eyebrow="Knowledge hub"
        title="Research, reports and programmes"
        intro="What we have learned and published, and the programmes we convene."
        pubs={pubs}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Knowledge hub' }]}
      />
      <Section lg>
        <Library pubs={pubs} />
      </Section>
      {hubProgrammes.length > 0 && (
        <Section tone="surface" lg>
          <SectionHead title="Programmes" action={<Link href="/knowledge-hub/programmes/" className="link inline-flex min-h-11 items-center gap-1.5">All programmes<ArrowRight size={16} aria-hidden="true" /></Link>} />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{hubProgrammes.map((p) => <li key={p._id}><ProgrammeCard programme={p} /></li>)}</ul>
        </Section>
      )}
      <Section lg>
        <SectionHead title="Browse by section" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {browse.map((b) => (
            <li key={b.href}>
              <Link href={b.href} className="lift group flex h-full min-h-28 flex-col justify-between rounded-lg bg-white p-5 shadow-soft">
                <span className="t-label group-hover:text-brand">{b.label}</span>
                <span className="mt-2 flex items-end justify-between gap-3 text-[13px] text-muted">{b.blurb}<ArrowRight size={16} aria-hidden="true" className="flex-none text-brand" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
