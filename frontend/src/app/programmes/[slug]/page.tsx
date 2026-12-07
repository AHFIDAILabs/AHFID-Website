import { notFound } from 'next/navigation';
import { Calendar, ExternalLink } from 'lucide-react';
import { BulletList, Breadcrumbs, Container, Eyebrow, Picture, RichText, Section, SectionHead, Stat, Tag, HeroBand } from '@/components/ui';
import { CtaBanner } from '@/components/cards';
import { EnquiryForm } from '@/components/Forms';
import { getProgramme, getProgrammes } from '@/lib/api';
import { cleanList, pageMeta, orNone } from '@/lib/utils';

export const dynamicParams = false;

export async function generateStaticParams() {
  return orNone((await getProgrammes()).filter((p) => p.slug).map((p) => ({ slug: p.slug as string })));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProgramme(slug);
  if (!p) return {};
  return pageMeta({ title: p.title, description: p.summary, path: `/programmes/${slug}/`, seo: p.seo, image: p.coverImage?.url });
}

export default async function ProgrammePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProgramme(slug);
  if (!p) notFound();
  const inHub = p.section === 'knowledge-hub';
  const topics = cleanList(p.topics);
  const delivered = cleanList(p.delivered);
  const stats = (p.stats ?? []).filter((s) => s.value);

  return (
    <article>
      <HeroBand>
          <Breadcrumbs items={inHub
            ? [{ label: 'Home', href: '/' }, { label: 'Knowledge hub', href: '/knowledge-hub/' }, { label: 'Programmes', href: '/knowledge-hub/programmes/' }, { label: p.title }]
            : [{ label: 'Home', href: '/' }, { label: 'What we do', href: '/what-we-do/' }, { label: 'Capacity building', href: '/what-we-do/capacity-building-and-leadership-development/' }, { label: p.title }]} />
          <div className={p.coverImage?.url ? 'grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]' : ''}>
            <div>
              <div className="mb-3 flex flex-wrap gap-2">{p.brand && <Tag tone="brand">{p.brand}</Tag>}{p.dateLabel && <Tag><Calendar size={11} className="mr-1 inline" aria-hidden="true" />{p.dateLabel}</Tag>}</div>
              <h1 className="t-page max-w-3xl">{p.title}</h1>
              {p.summary && <p className="t-lead mt-4 max-w-3xl text-muted">{p.summary}</p>}
              {p.externalUrl && <a href={p.externalUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6">Visit the programme site<ExternalLink size={16} aria-hidden="true" /></a>}
            </div>
            {p.coverImage?.url && <div className="aspect-[3/2] overflow-hidden rounded-lg"><Picture img={p.coverImage} priority sizes="(min-width:1024px) 480px, 100vw" /></div>}
          </div>
        </HeroBand>

      {stats.length > 0 && (
        <Section>
          <dl className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-5">{stats.map((s) => <div key={s.label}><dt className="sr-only">{s.label}</dt><dd><Stat value={s.value} label={s.label} /></dd></div>)}</dl>
        </Section>
      )}

      <Section tone={stats.length ? 'surface' : 'white'} lg>
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="space-y-8">
            {p.audience && <div><Eyebrow>For</Eyebrow><p className="t-lead">{p.audience}</p></div>}
            {p.format && <div><Eyebrow>Format</Eyebrow><p className="t-lead">{p.format}</p></div>}
            {p.body && <RichText text={p.body} />}
          </div>
          <div className="space-y-8">
            {topics.length > 0 && <div><SectionHead title="What it covers" /><BulletList items={topics} /></div>}
            {delivered.length > 0 && <div><h2 className="t-sub mb-3">Delivered for</h2><BulletList items={delivered} /></div>}
          </div>
        </div>
      </Section>

      {!inHub && (
        <Section lg>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
            <div><SectionHead title="Ask about this programme" intro="Every programme can be tailored to your organisation, sector and staff level, in person in Abuja, at your location, or online." /></div>
            <EnquiryForm type="training" reference={p.title} messageLabel="What does your team need?" submitLabel="Send enquiry" />
          </div>
        </Section>
      )}
      {inHub && <CtaBanner text="Interested in this programme?" label="Get in touch" href="/get-involved/general-enquiries/" />}
    </article>
  );
}
