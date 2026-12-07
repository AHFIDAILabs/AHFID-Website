import { Building2, MapPin } from 'lucide-react';
import { ArrowLink, BulletList, Container, PageHeader, Section, SectionHead, Stat } from '@/components/ui';
import { getPage, getSettings } from '@/lib/api';
import { clean, cleanList, pageMeta } from '@/lib/utils';

export async function generateMetadata() {
  const page = await getPage('about');
  return pageMeta({ title: 'About AHFID', description: page?.content?.lead, path: '/who-we-are/', seo: page?.seo });
}

export default async function WhoWeArePage() {
  const [page, settings] = await Promise.all([getPage('about'), getSettings()]);
  const c = page?.content ?? {};
  const body: string[] = cleanList(c.body);
  const stats = (settings.stats ?? []).filter((s) => s.verified !== false);
  return (
    <>
      <PageHeader eyebrow="Who we are" title="About AHFID" intro={clean(c.lead)} crumbs={[{ label: 'Home', href: '/' }, { label: 'Who we are' }]} />
      <Section lg>
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div className="prose-ahfid text-[17px]">
            {body.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <aside aria-label="Offices" className="aside-card space-y-6">
            {(settings.offices ?? []).map((o) => (
              <div key={o.city} className="border-l-2 border-brand pl-4">
                <p className="t-label flex items-center gap-2">{o.headquarters ? <Building2 size={16} aria-hidden="true" /> : <MapPin size={16} aria-hidden="true" />}{o.city}{o.headquarters ? ' (head office)' : ''}</p>
                <p className="t-small text-muted">{[clean(o.address), o.country].filter(Boolean).join(', ')}</p>
              </div>
            ))}
          </aside>
        </div>
      </Section>

      {stats.length > 0 && (
        <Section tone="surface">
          <dl className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {stats.map((s) => <div key={s.label}><dt className="sr-only">{s.label}</dt><dd><Stat value={s.value} label={s.label} /></dd></div>)}
          </dl>
        </Section>
      )}

      {Array.isArray(c.sectors) && c.sectors.length > 0 && (
        <Section>
          <SectionHead title="Sectors we work in" />
          <BulletList items={cleanList(c.sectors)} className="columns-1 gap-10 sm:columns-2 lg:columns-3 [&>li]:break-inside-avoid" />
        </Section>
      )}

      <Section tone="surface">
        <Container className="!px-0">
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              ['Vision, mission & values', '/who-we-are/vision-mission-values/'],
              ['Our approach', '/who-we-are/our-approach/'],
              ['Leadership & governance', '/who-we-are/leadership-governance/'],
              ['Our partners', '/who-we-are/our-partners/'],
            ].map(([l, h]) => (
              <li key={h} className="lift rounded-lg bg-white p-5 shadow-soft"><ArrowLink href={h}>{l}</ArrowLink></li>
            ))}
          </ul>
        </Container>
      </Section>
    </>
  );
}
