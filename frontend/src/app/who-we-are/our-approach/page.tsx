import { PageHeader, Section, SectionHead } from '@/components/ui';
import { getPage } from '@/lib/api';
import { cleanList, pageMeta } from '@/lib/utils';

export async function generateMetadata() {
  const page = await getPage('our-approach');
  return pageMeta({ title: 'Our approach', description: 'How AHFID works with partners: understand, design, deliver, advise and sustain.', path: '/who-we-are/our-approach/', seo: page?.seo });
}

export default async function OurApproachPage() {
  const page = await getPage('our-approach');
  const steps: { title: string; body?: string }[] = page?.content?.steps ?? [];
  const principles = cleanList(page?.content?.principles);
  return (
    <>
      <PageHeader eyebrow="Who we are" title="Our approach" intro="Every assignment follows the same sequence, so partners know what to expect and when." crumbs={[{ label: 'Home', href: '/' }, { label: 'Who we are', href: '/who-we-are/' }, { label: 'Our approach' }]} />
      <Section lg>
        {steps.length > 0 && (
          <ol className="divide-y divide-line border-y border-line">
            {steps.map((s, i) => (
              <li key={s.title} className="grid gap-2 py-6 md:grid-cols-[80px_240px_1fr] md:gap-6">
                <span className="text-[28px] font-extrabold leading-none text-brand" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <h2 className="t-sub"><span className="sr-only">Step {i + 1}: </span>{s.title}</h2>
                <p className="text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        )}
      </Section>
      {principles.length > 0 && (
        <Section tone="surface">
          <SectionHead title="How we hold ourselves to it" />
          <ul className="flex flex-wrap gap-3">
            {principles.map((p) => <li key={p} className="rounded-lg bg-white px-5 py-3 font-semibold shadow-soft">{p}</li>)}
          </ul>
        </Section>
      )}
    </>
  );
}
