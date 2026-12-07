import { notFound } from 'next/navigation';
import Link from 'next/link';
import { CalendarDays, Download, ExternalLink, FileText, MapPin } from 'lucide-react';
import { Breadcrumbs, Container, EmptyState, PageHeader, RichText, Section, SectionHead, Tag, HeroBand } from '@/components/ui';
import { CtaBanner, ProgrammeCard, ProjectCard, PublicationCard } from '@/components/cards';
import { Library } from '@/components/Library';
import { LibraryHero } from '@/components/LibraryHero';
import { getProgrammes, getPublication, getPublications } from '@/lib/api';
import { formatDate, HUB_RESERVED, HUB_SECTIONS, pageMeta, PUB_TYPE_LABELS } from '@/lib/utils';

export const dynamicParams = false;

export async function generateStaticParams() {
  const pubs = await getPublications();
  return [
    ...HUB_RESERVED.map((slug) => ({ slug })),
    ...pubs.filter((p) => p.slug && !HUB_RESERVED.includes(p.slug)).map((p) => ({ slug: p.slug as string })),
  ];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const section = HUB_SECTIONS.find((s) => s.slug === slug);
  if (section) return pageMeta({ title: section.label, description: section.blurb, path: `/knowledge-hub/${slug}/` });
  if (slug === 'programmes') return pageMeta({ title: 'Programmes', description: 'Fellowships, convenings and networks convened by AHFID.', path: '/knowledge-hub/programmes/' });
  const p = await getPublication(slug);
  if (!p) return {};
  return pageMeta({ title: p.title, description: p.summary, path: `/knowledge-hub/${slug}/`, seo: p.seo, image: p.coverImage?.url });
}

export default async function HubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  /* ---- Section listing ---- */
  const section = HUB_SECTIONS.find((s) => s.slug === slug);
  if (section) {
    const pubs = (await getPublications()).filter((p) => section.types.includes(p.type || 'unclassified'));
    return (
      <>
        <LibraryHero
          eyebrow="Knowledge hub"
          title={section.label}
          intro={section.blurb}
          pubs={pubs}
          crumbs={[{ label: 'Home', href: '/' }, { label: 'Knowledge hub', href: '/knowledge-hub/' }, { label: section.label }]}
        />
        <Section lg>
          <Library pubs={pubs} lockedTypes />
        </Section>
      </>
    );
  }

  /* ---- Programmes listing ---- */
  if (slug === 'programmes') {
    const programmes = (await getProgrammes()).filter((p) => p.section === 'knowledge-hub');
    return (
      <>
        <PageHeader eyebrow="Knowledge hub" title="Programmes" intro="Fellowships, convenings and networks convened by AHFID. Training programmes are listed under Capacity building." crumbs={[{ label: 'Home', href: '/' }, { label: 'Knowledge hub', href: '/knowledge-hub/' }, { label: 'Programmes' }]} />
        <Section lg>
          {programmes.length ? <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{programmes.map((p) => <li key={p._id}><ProgrammeCard programme={p} /></li>)}</ul> : <EmptyState icon={FileText} title="No programmes listed right now" />}
        </Section>
      </>
    );
  }

  /* ---- Publication detail ---- */
  const pub = await getPublication(slug);
  if (!pub) notFound();
  const all = await getPublications();
  const related = all.filter((o) => o._id !== pub._id && (o.type === pub.type || (o.projects ?? []).some((pr) => (pub.projects ?? []).some((x) => x._id === pr._id)))).slice(0, 3);
  const isEvent = pub.type === 'event' || pub.type === 'webinar';

  return (
    <article>
      <HeroBand>
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Knowledge hub', href: '/knowledge-hub/' }, { label: pub.title }]} />
          <div className="mb-3 flex flex-wrap items-center gap-3"><Tag tone="brand">{PUB_TYPE_LABELS[pub.type || 'unclassified']}</Tag>{pub.date && <span className="t-small text-muted">{formatDate(pub.date)}</span>}</div>
          <h1 className="t-page max-w-4xl">{pub.title}</h1>
          {(pub.authors ?? []).length > 0 && <p className="t-lead mt-3 text-muted">By {pub.authors!.join(', ')}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            {pub.file?.url && <a href={pub.file.url} className="btn btn-primary" download><Download size={18} aria-hidden="true" />Download{pub.file.bytes ? ` (${Math.max(1, Math.round(pub.file.bytes / 1024 / 1024 * 10) / 10)} MB)` : ''}</a>}
            {pub.externalUrl && <a href={pub.externalUrl} className="btn btn-secondary" target="_blank" rel="noopener noreferrer">Read at source<ExternalLink size={16} aria-hidden="true" /></a>}
          </div>
        </HeroBand>

      <Section lg>
        <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
          <div>
            {pub.summary && <section aria-label="Summary"><h2 className="t-section mb-3">Summary</h2><RichText text={pub.summary} className="text-[17px]" /></section>}
            {pub.body && <div className="mt-8"><RichText text={pub.body} /></div>}
          </div>
          <aside className="aside-card space-y-6 text-[15px]">
            {isEvent && pub.event && (
              <div className="rounded-lg border border-line p-5">
                {pub.event.startsAt && <p className="flex gap-2"><CalendarDays size={18} className="mt-0.5 flex-none text-brand" aria-hidden="true" />{formatDate(pub.event.startsAt)}</p>}
                {pub.event.location && <p className="mt-2 flex gap-2"><MapPin size={18} className="mt-0.5 flex-none text-brand" aria-hidden="true" />{pub.event.location}</p>}
                {pub.event.registrationUrl && <a href={pub.event.registrationUrl} className="btn btn-primary mt-4 w-full" target="_blank" rel="noopener noreferrer">Register</a>}
              </div>
            )}
            {(pub.tags ?? []).length > 0 && <div><h2 className="t-label mb-2">Topics</h2><ul className="flex flex-wrap gap-2">{pub.tags!.map((t) => <li key={t}><Tag>{t}</Tag></li>)}</ul></div>}
          </aside>
        </div>
      </Section>

      {(pub.projects ?? []).length > 0 && (
        <Section tone="surface" lg>
          <SectionHead title="Related projects" />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{pub.projects!.map((p) => <li key={p._id}><ProjectCard project={p} /></li>)}</ul>
        </Section>
      )}
      {related.length > 0 && (
        <Section lg>
          <SectionHead title="Related publications" />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{related.map((p) => <li key={p._id}><PublicationCard pub={p} /></li>)}</ul>
        </Section>
      )}
      <CtaBanner text="Want to work with us on research or evaluation?" label="Collaborate with us" href="/get-involved/collaborate-with-us/" />
    </article>
  );
}
