import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { Breadcrumbs, Container, Picture, Section, SectionHead, Stat, Tag, HeroBand } from '@/components/ui';
import { CtaBanner } from '@/components/cards';
import { getTool, getTools } from '@/lib/api';
import { cleanList, orNone, pageMeta } from '@/lib/utils';

export const dynamicParams = false;

const STAGE: Record<string, string> = { 'in-use': 'In use', testing: 'In testing', mvp: 'MVP', prototype: 'Prototype', 'proof-of-concept': 'Proof of concept' };
const CAP_SLUG = 'digital-solutions-and-emerging-technologies';

/** Only featured tools get their own page; the rest are listed on the Digital Solutions page. */
export async function generateStaticParams() {
  return orNone((await getTools()).filter((t) => t.featured && t.slug).map((t) => ({ slug: t.slug as string })));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = await getTool(slug);
  if (!t) return {};
  return pageMeta({ title: t.name, description: t.summary, path: `/tools/${slug}/`, seo: t.seo, image: t.coverImage?.url });
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [tool, all] = await Promise.all([getTool(slug), getTools()]);
  if (!tool) notFound();
  const steps = cleanList(tool.howItWorks);
  const stats = (tool.stats ?? []).filter((s) => s.value);
  const others = all.filter((o) => o._id !== tool._id).slice(0, 6);

  return (
    <article>
      <HeroBand>
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'What we do', href: '/what-we-do/' }, { label: 'Digital solutions & emerging technologies', href: `/what-we-do/${CAP_SLUG}/` }, { label: tool.name }]} />
          <div className={tool.coverImage?.url ? 'grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]' : ''}>
            <div>
              <div className="mb-3 flex flex-wrap gap-2">
                {tool.category && <Tag>{tool.category}</Tag>}
                {tool.stage && <Tag tone="brand">{STAGE[tool.stage]}</Tag>}
              </div>
              <h1 className="t-page max-w-3xl">{tool.name}</h1>
              {tool.summary && <p className="t-lead mt-4 max-w-3xl text-muted">{tool.summary}</p>}
              {tool.externalUrl && <a href={tool.externalUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6">Visit the tool<ExternalLink size={16} aria-hidden="true" /></a>}
            </div>
            {tool.coverImage?.url && <div className="aspect-[3/2] overflow-hidden rounded-lg"><Picture img={tool.coverImage} priority sizes="(min-width:1024px) 480px, 100vw" /></div>}
          </div>
        </HeroBand>

      {stats.length > 0 && (
        <Section>
          <dl className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((s) => <div key={s.label}><dt className="sr-only">{s.label}</dt><dd><Stat value={s.value} label={s.label} /></dd></div>)}
          </dl>
        </Section>
      )}

      {steps.length > 0 && (
        <Section tone={stats.length ? 'surface' : 'white'} lg>
          <SectionHead title="How it works" />
          <ol className="divide-y divide-line border-y border-line">
            {steps.map((s, i) => (
              <li key={i} className="grid gap-2 py-5 md:grid-cols-[64px_1fr] md:gap-6">
                <span className="text-[24px] font-extrabold leading-none text-brand" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <p><span className="sr-only">Step {i + 1}: </span>{s}</p>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {others.length > 0 && (
        <Section lg>
          <SectionHead title="Other AI4SID tools" />
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {others.map((o) => <li key={o._id}>{o.featured ? <Link href={`/tools/${o.slug}/`} className="link">{o.name}</Link> : <span>{o.name}</span>}</li>)}
          </ul>
          <p className="mt-6"><Link href={`/what-we-do/${CAP_SLUG}/`} className="link">See all tools on the Digital solutions page</Link></p>
        </Section>
      )}

      <CtaBanner text="Interested in using or testing this tool?" label="Collaborate with us" href="/get-involved/collaborate-with-us/" />
    </article>
  );
}
