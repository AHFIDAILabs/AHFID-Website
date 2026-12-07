import { CoreValues } from '@/components/CoreValues';
import { PageHeader, Section, SectionHead } from '@/components/ui';
import { cx } from '@/lib/utils';
import { getSettings } from '@/lib/api';
import { clean, pageMeta } from '@/lib/utils';

export async function generateMetadata() {
  const s = await getSettings();
  return pageMeta({ title: 'Vision, mission and values', description: s.mission, path: '/who-we-are/vision-mission-values/' });
}

export default async function VisionMissionValuesPage() {
  const s = await getSettings();
  const vision = clean(s.vision);
  const mission = clean(s.mission);
  const values = s.coreValues ?? [];
  return (
    <>
      <PageHeader eyebrow="Who we are" title="Vision, mission and values" crumbs={[{ label: 'Home', href: '/' }, { label: 'Who we are', href: '/who-we-are/' }, { label: 'Vision, mission & values' }]} />
      {mission && <Mission text={mission} />}
      {vision && <Vision text={vision} />}
      {values.length > 0 && (
        <Section tone="surface" lg>
          <SectionHead title="Core values" />
          <CoreValues values={values} />
        </Section>
      )}
    </>
  );
}

/** The mission text lists what its "bespoke solutions" encompass. When it does, those items are pulled out as cards (same words, nothing added). */
function parts(text: string): string[] {
  const m = text.match(/encompass(?:es)?\s+(.+?)\.?\s*$/i);
  if (!m) return [];
  const items = m[1].split(/\s*,\s*(?:and\s+)?|\s+and\s+/i).map((t) => t.trim()).filter(Boolean);
  return items.length >= 2 && items.length <= 6 ? items.map((t) => t.charAt(0).toUpperCase() + t.slice(1)) : [];
}

function Mission({ text }: { text: string }) {
  const items = parts(text);
  return (
    <Section lg>
      <div className={cx('grid gap-10 lg:gap-16', items.length > 0 && 'lg:grid-cols-[1.15fr_1fr]')}>
        <div>
          <p className="t-eyebrow">Our mission</p>
          <p className="mt-5 border-l-4 border-brand pl-6 text-[24px] font-semibold leading-[1.4] tracking-[-0.01em] md:text-[32px]">{text}</p>
        </div>
        {items.length > 0 && (
          <div>
            <p className="t-label mb-4 text-muted">Bespoke solutions that encompass</p>
            <ol className="grid gap-3 sm:grid-cols-2">
              {items.map((t, i) => (
                <li key={t} className="tile-hover flex flex-col gap-3 rounded-lg border border-line bg-surface p-5">
                  <span className="text-[14px] font-extrabold text-brand" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <span className="t-sub">{t}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </Section>
  );
}

function Vision({ text }: { text: string }) {
  return (
    <Section tone="surface" lg>
      <p className="t-eyebrow">Our vision</p>
      <p className="mt-5 max-w-4xl border-l-4 border-brand pl-6 text-[24px] font-semibold leading-[1.4] tracking-[-0.01em] md:text-[32px]">{text}</p>
    </Section>
  );
}
