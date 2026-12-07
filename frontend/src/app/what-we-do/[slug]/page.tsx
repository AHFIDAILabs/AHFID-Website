import { notFound } from 'next/navigation';
import { ArrowLeft, Check } from 'lucide-react';
import Link from 'next/link';
import { ArrowLink, BulletList, Breadcrumbs, Container, Eyebrow, Picture, Section, SectionHead, Stat, HeroBand } from '@/components/ui';
import { CtaBanner, ProgrammeCard, ProjectCard, PublicationCard } from '@/components/cards';
import { getCapabilities, getCapability, getProgrammes, getProjects, getPublications, getTools } from '@/lib/api';
import { ToolsSection } from '@/components/Tools';
import { clean, cleanList, pageMeta, orNone } from '@/lib/utils';

export const dynamicParams = false;

export async function generateStaticParams() {
  return orNone((await getCapabilities()).filter((c) => c.slug).map((c) => ({ slug: c.slug as string })));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getCapability(slug);
  if (!c) return {};
  return pageMeta({ title: c.title, description: c.summary || c.intro, path: `/what-we-do/${slug}/`, seo: c.seo, image: c.heroImage?.url });
}

export default async function CapabilityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [cap, projects, programmes, pubs, allTools] = await Promise.all([getCapability(slug), getProjects(), getProgrammes(), getPublications(), getTools()]);
  if (!cap) notFound();

  const related = projects.filter((p) => p.capability?._id === cap._id);
  const relatedIds = new Set(related.map((p) => p._id));
  const relPubs = pubs.filter((p) => (p.projects ?? []).some((pr) => relatedIds.has(pr._id)));
  const tools = allTools.filter((t) => t.capability?._id === cap._id);
  const progs = programmes.filter((p) => p.section === 'capacity-building' && p.capability?._id === cap._id);
  const evidence = (cap.evidence ?? []).filter((e) => clean(e.value));
  const competencies = cleanList(cap.competencies);

  return (
    <>
      <HeroBand>
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'What we do', href: '/what-we-do/' }, { label: cap.title }]} />
          <div className={cap.heroImage?.url ? 'grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]' : ''}>
            <div>
              <Eyebrow>What we do</Eyebrow>
              <h1 className="t-page mt-4 max-w-3xl">{cap.title}</h1>
              {cap.intro && <p className="t-lead mt-4 max-w-3xl text-muted">{cap.intro}</p>}
            </div>
            {cap.heroImage?.url && <div className="aspect-[4/3] overflow-hidden rounded-lg"><Picture img={cap.heroImage} priority sizes="(min-width:1024px) 480px, 100vw" /></div>}
          </div>
        </HeroBand>

      {(cap.challenges ?? []).length > 0 && (
        <Section lg>
          <SectionHead title="Challenges we help with" />
          <ul className="grid gap-x-10 gap-y-6 md:grid-cols-2">
            {cap.challenges!.map((c) => <li key={c.title} className="border-t-2 border-brand pt-4"><h3 className="t-sub mb-1">{c.title}</h3><p className="text-muted">{c.body}</p></li>)}
          </ul>
        </Section>
      )}

      {competencies.length > 0 && (
        <Section tone="surface" lg>
          <SectionHead title="Technical competencies" />
          <ul className="grid gap-3 md:grid-cols-2">
            {competencies.map((c) => (
              <li key={c} className="tile-hover flex gap-3 rounded-lg bg-white p-4 shadow-soft md:p-5"><Check size={20} strokeWidth={2.25} className="mt-0.5 flex-none text-brand" aria-hidden="true" /><span>{c}</span></li>
            ))}
          </ul>
        </Section>
      )}

      {tools.length > 0 && (
        <Section lg>
          <SectionHead title="AI4SID tools" intro="Tools built through AI4SID, grouped by how far along they are." />
          <ToolsSection tools={tools} />
        </Section>
      )}

      {(cap.methodology ?? []).length > 0 && (
        <Section lg>
          <SectionHead title="Methodology" />
          <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
            {cap.methodology!.map((m, i) => (
              <li key={m.title} className="border-t-2 border-ink pt-4">
                <p className="mb-2 text-[13px] font-bold text-brand" aria-hidden="true">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="t-sub mb-1">{m.title}</h3>
                <p className="text-[15px] text-muted">{m.body}</p>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {progs.length > 0 && (
        <Section tone="surface" lg>
          <SectionHead title="Programmes" intro="Training and fellowship programmes delivered under this area." />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{progs.map((p) => <li key={p._id}><ProgrammeCard programme={p} /></li>)}</ul>
        </Section>
      )}

      {related.length > 0 && (
        <Section lg>
          <SectionHead title="Related projects" action={<ArrowLink href="/our-work/">All projects</ArrowLink>} />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{related.slice(0, 6).map((p) => <li key={p._id}><ProjectCard project={p} /></li>)}</ul>
        </Section>
      )}

      {evidence.length > 0 && (
        <Section tone="surface">
          <SectionHead title="Evidence and outcomes" />
          <dl className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {evidence.map((e) => <div key={e.label}><dt className="sr-only">{e.label}</dt><dd><Stat value={e.value} label={e.label} /></dd></div>)}
          </dl>
        </Section>
      )}

      {relPubs.length > 0 && (
        <Section lg>
          <SectionHead title="Related publications" />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{relPubs.slice(0, 3).map((p) => <li key={p._id}><PublicationCard pub={p} /></li>)}</ul>
        </Section>
      )}

      <CtaBanner text={clean(cap.ctaTitle) || `Talk to us about ${cap.title.toLowerCase()}.`} label="Start a conversation" href="/get-involved/partner-with-us/" />
      <Container className="py-6"><Link href="/what-we-do/" className="link inline-flex min-h-11 items-center gap-2"><ArrowLeft size={16} aria-hidden="true" />All areas of work</Link></Container>
    </>
  );
}
