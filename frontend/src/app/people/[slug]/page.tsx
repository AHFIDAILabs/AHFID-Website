import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ExternalLink, Mail, Users } from 'lucide-react';
import { BulletList, Breadcrumbs, Container, EmptyState, PageHeader, Picture, RichText, Section, SectionHead, Tag, HeroBand } from '@/components/ui';
import { ProfileCard, ProjectCard, PublicationCard } from '@/components/cards';
import { PortraitTile } from '@/components/PersonTile';
import { getPeople, getPerson } from '@/lib/api';
import { pageMeta, TIER_BY_SLUG, TIER_LABELS, TIER_SLUGS } from '@/lib/utils';

export const dynamicParams = false;

export async function generateStaticParams() {
  const people = await getPeople();
  return [
    ...Object.values(TIER_SLUGS).map((slug) => ({ slug })),
    ...people.filter((p) => p.slug).map((p) => ({ slug: p.slug as string })),
  ];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tier = TIER_BY_SLUG[slug];
  if (tier) return pageMeta({ title: TIER_LABELS[tier], description: `${TIER_LABELS[tier]} at AHFID.`, path: `/people/${slug}/` });
  const p = await getPerson(slug);
  if (!p) return {};
  return pageMeta({ title: p.name, description: [p.role, p.bio].filter(Boolean).join('. '), path: `/people/${slug}/`, seo: p.seo, image: p.portrait?.url });
}

export default async function PeopleSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tier = TIER_BY_SLUG[slug];

  /* ---- Tier listing ---- */
  if (tier) {
    const items = (await getPeople()).filter((p) => p.tier === tier);
    return (
      <>
        <PageHeader eyebrow="People" title={TIER_LABELS[tier]} crumbs={[{ label: 'Home', href: '/' }, { label: 'People', href: '/people/' }, { label: TIER_LABELS[tier] }]} />
        <Section lg>
          {items.length ? (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{items.map((p) => <li key={p._id}><ProfileCard person={p} /></li>)}</ul>
          ) : (
            <EmptyState icon={Users} title="Profiles are being prepared">There are no published profiles in this group yet. <Link href="/people/" className="link">See everyone</Link>.</EmptyState>
          )}
        </Section>
      </>
    );
  }

  /* ---- Profile ---- */
  const person = await getPerson(slug);
  if (!person) notFound();
  const p = person;
  return (
    <article>
      <HeroBand>
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'People', href: '/people/' }, { label: TIER_LABELS[p.tier], href: `/people/${TIER_SLUGS[p.tier]}/` }, { label: p.name }]} />
          <div className="grid items-center gap-8 md:grid-cols-[240px_1fr]">
            <div className="w-44 md:w-full"><PortraitTile person={p} priority /></div>
            <div>
              <h1 className="t-page">{p.name}</h1>
              {p.role && <p className="t-lead mt-2 text-muted">{p.role}</p>}
              <div className="mt-4 flex flex-wrap gap-4 text-[15px]">
                {p.linkedin && <a href={p.linkedin} className="link inline-flex min-h-11 items-center gap-1.5" target="_blank" rel="noopener noreferrer">LinkedIn<ExternalLink size={14} aria-hidden="true" /></a>}
                {p.email && <a href={`mailto:${p.email}`} className="link inline-flex min-h-11 items-center gap-1.5"><Mail size={14} aria-hidden="true" />{p.email}</a>}
              </div>
            </div>
          </div>
        </HeroBand>
      <Section lg>
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            {p.bio && <><h2 className="t-section mb-3">Biography</h2><RichText text={p.bio} className="text-[17px]" /></>}
          </div>
          <div className="aside-card space-y-8">
            {(p.expertise ?? []).length > 0 && <div><h2 className="t-label mb-3">Expertise</h2><ul className="flex flex-wrap gap-2">{p.expertise!.map((e) => <li key={e}><Tag>{e}</Tag></li>)}</ul></div>}
            {(p.qualifications ?? []).length > 0 && <div><h2 className="t-label mb-3">Qualifications</h2><BulletList items={p.qualifications} /></div>}
          </div>
        </div>
      </Section>
      {(p.publications ?? []).length > 0 && (
        <Section tone="surface" lg><SectionHead title="Publications" /><ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{p.publications!.map((x) => <li key={x._id}><PublicationCard pub={x} /></li>)}</ul></Section>
      )}
      {(p.projects ?? []).length > 0 && (
        <Section lg><SectionHead title="Related projects" /><ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{p.projects!.map((x) => <li key={x._id}><ProjectCard project={x} /></li>)}</ul></Section>
      )}
    </article>
  );
}
