import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Calendar, MapPin, Building2 } from 'lucide-react';
import { ArrowLink, BulletList, Breadcrumbs, Container, Eyebrow, Picture, RichText, Section, SectionHead, Stat, Tag, HeroBand } from '@/components/ui';
import { CtaBanner, ProfileCard, ProjectCard, PublicationCard } from '@/components/cards';
import { Gallery } from '@/components/Gallery';
import { getProject, getProjects } from '@/lib/api';
import { clean, cleanList, pageMeta, orNone } from '@/lib/utils';

export const dynamicParams = false;

export async function generateStaticParams() {
  return orNone((await getProjects()).filter((p) => p.slug).map((p) => ({ slug: p.slug as string })));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProject(slug);
  if (!p) return {};
  return pageMeta({ title: p.title, description: p.summary || p.overview, path: `/our-work/${slug}/`, seo: p.seo, image: p.heroImage?.url });
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-t border-line py-8 md:grid-cols-[220px_1fr] md:gap-10">
      <h2 className="t-sub">{title}</h2>
      <div>{children}</div>
    </div>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [project, all] = await Promise.all([getProject(slug), getProjects()]);
  if (!project) notFound();
  const p = project;

  const results = (p.results ?? []).filter((r) => clean(r.value));
  // Related projects: same capability, then same thematic area
  const sameCap = all.filter((o) => o._id !== p._id && o.capability?._id && o.capability._id === p.capability?._id);
  const themeIds = new Set((p.thematicAreas ?? []).map((t) => t._id));
  const sameTheme = all.filter((o) => o._id !== p._id && !sameCap.includes(o) && (o.thematicAreas ?? []).some((t) => themeIds.has(t._id)));
  const relatedProjects = [...sameCap, ...sameTheme].slice(0, 3);

  const facts: { icon: typeof MapPin; label: string; value?: string }[] = [
    { icon: Building2, label: 'Client', value: p.client },
    { icon: MapPin, label: 'Location', value: p.locationText },
    { icon: Calendar, label: 'Period', value: p.periodLabel },
  ];

  return (
    <article>
      <HeroBand>
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Our work', href: '/our-work/' }, { label: p.title }]} />
          <div className={p.heroImage?.url ? 'grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]' : ''}>
            <div>
              <div className="mb-3 flex flex-wrap gap-2">
                {p.caseStudy && <Tag tone="brand">Case study</Tag>}
                {(p.thematicAreas ?? []).map((t) => <Tag key={t._id}>{t.name}</Tag>)}
              </div>
              <h1 className="t-page max-w-4xl">{p.title}</h1>
              {p.summary && <p className="t-lead mt-4 max-w-3xl text-muted">{p.summary}</p>}
            </div>
            {p.heroImage?.url && <div className="aspect-[4/3] overflow-hidden rounded-lg"><Picture img={p.heroImage} priority sizes="(min-width:1024px) 480px, 100vw" /></div>}
          </div>
          <dl className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-3">
            {[...facts, { icon: Building2, label: 'Funder', value: p.funder }].filter((f) => f.value).map(({ icon: Icon, label, value }) => (
              <div key={label}>
                <dt className="t-small flex items-center gap-2 text-muted"><Icon size={16} className="flex-none text-brand" aria-hidden="true" />{label}</dt>
                <dd className="mt-1 pl-6 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </HeroBand>

      {results.length > 0 && (
        <Section tone="white">
          <dl className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {results.map((r) => <div key={r.label}><dt className="sr-only">{r.label}</dt><dd><Stat value={r.value} label={r.label} /></dd></div>)}
          </dl>
        </Section>
      )}

      <Section>
        <div className="max-w-5xl">
          {p.overview && <Block title="Overview"><RichText text={p.overview} /></Block>}
          {p.challenge && <Block title="Background and challenge"><RichText text={p.challenge} /></Block>}
          {cleanList(p.objectives).length > 0 && <Block title="Objectives"><BulletList items={cleanList(p.objectives)} /></Block>}
          {p.role && p.role !== p.summary && <Block title="AHFID’s role"><RichText text={p.role} /></Block>}
          {(p.services ?? []).length > 0 && <Block title="Services"><BulletList items={p.services} /></Block>}
          {p.methodology && <Block title="Methodology"><RichText text={p.methodology} /></Block>}
          {cleanList(p.activities).length > 0 && <Block title="Activities"><BulletList items={cleanList(p.activities)} /></Block>}
          {cleanList(p.deliverables).length > 0 && <Block title="What we delivered"><BulletList items={cleanList(p.deliverables)} /></Block>}
          {p.usage && <Block title="How it is used"><RichText text={p.usage} /></Block>}
          {p.lessons && <Block title="Lessons learned"><RichText text={p.lessons} /></Block>}
        </div>
      </Section>

      {(p.gallery ?? []).some((g) => g.url) && (
        <Section tone="surface" lg>
          <SectionHead title="Photos from the project" />
          <Gallery items={(p.gallery ?? []).filter((g) => g.url).map((g) => ({ src: g.url, alt: g.alt }))} />
        </Section>
      )}

      {(p.publications ?? []).length > 0 && (
        <Section tone="surface" lg>
          <SectionHead title="Related publications" />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{p.publications!.map((x) => <li key={x._id}><PublicationCard pub={x} /></li>)}</ul>
        </Section>
      )}

      {(p.people ?? []).length > 0 && (
        <Section lg>
          <SectionHead title="Related people" />
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{p.people!.map((x) => <li key={x._id}><ProfileCard person={x} /></li>)}</ul>
        </Section>
      )}

      {relatedProjects.length > 0 && (
        <Section tone="surface" lg>
          <SectionHead title="Related projects" action={<ArrowLink href="/our-work/">All projects</ArrowLink>} />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{relatedProjects.map((x) => <li key={x._id}><ProjectCard project={x} /></li>)}</ul>
        </Section>
      )}

      <CtaBanner text="Working on something similar? Tell us about it." label="Start a conversation" href="/get-involved/partner-with-us/" />
      <Container className="py-6"><Link href="/our-work/" className="link inline-flex min-h-11 items-center">Back to all projects</Link></Container>
    </article>
  );
}
