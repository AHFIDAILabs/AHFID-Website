import { Mail, MapPin, Phone } from 'lucide-react';
import { Breadcrumbs, Container, Eyebrow, Section, HeroBand } from '@/components/ui';
import { EnquiryForm } from '@/components/Forms';
import { AUDIENCES, type GetInvolvedPage } from '@/lib/content';
import { clean } from '@/lib/utils';
import type { PageDoc, Settings } from '@/lib/types';

/** Shared layout for the four Get Involved form pages (and /contact). CMS page content overrides the fallbacks. */
export function FormPage({ def, settings, page, crumbParent = true }: { def: GetInvolvedPage; settings: Settings; page: PageDoc | null; crumbParent?: boolean }) {
  const c = page?.content ?? {};
  const lead = clean(c.lead) || def.lead;
  const audiences: { who: string; help: string }[] = Array.isArray(c.audiences) && c.audiences.length ? c.audiences : AUDIENCES;
  const phones = settings.phones ?? [];
  return (
    <>
      <HeroBand>
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, ...(crumbParent ? [{ label: 'Get involved', href: '/get-involved/' }] : []), { label: def.title }]} />
          <Eyebrow>{def.kicker}</Eyebrow>
          <h1 className="t-page mt-4 max-w-3xl">{def.title}</h1>
          <p className="t-lead mt-4 max-w-3xl text-muted">{lead}</p>
        </HeroBand>

      {def.slug === 'partner-with-us' && (
        <Section lg>
          <h2 className="t-section mb-6">Who we work with</h2>
          <div className="scroll-x" tabIndex={0} role="region" aria-label="Who we work with, scrollable table">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <caption className="sr-only">Who we work with and how we can help</caption>
              <thead><tr className="border-b-2 border-ink"><th scope="col" className="w-1/3 py-3 pr-6 t-label">Who</th><th scope="col" className="py-3 t-label">How we can help</th></tr></thead>
              <tbody>
                {audiences.map((a) => (
                  <tr key={a.who} className="border-b border-line align-top"><th scope="row" className="py-4 pr-6 font-semibold">{a.who}</th><td className="py-4 text-muted">{a.help}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      <Section tone={def.slug === 'partner-with-us' ? 'surface' : 'white'} lg>
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="t-section mb-6">{def.slug === 'general-enquiries' ? 'Send us a message' : 'Start a conversation'}</h2>
            <EnquiryForm type={def.formType} messageLabel={def.messageLabel} showSubject={def.formType === 'general'} />
          </div>
          <aside aria-label="Contact details" className="aside-card space-y-6 text-[15px]">
            {settings.email && <p className="flex gap-3"><Mail size={18} className="mt-0.5 flex-none text-brand" aria-hidden="true" /><a href={`mailto:${settings.email}`} className="link">{settings.email}</a></p>}
            {phones.map((p) => <p key={p} className="flex gap-3"><Phone size={18} className="mt-0.5 flex-none text-brand" aria-hidden="true" /><a href={`tel:${p.replace(/\s/g, '')}`} className="link">{p}</a></p>)}
            {(settings.offices ?? []).map((o) => (
              <address key={o.city} className="not-italic">
                <p className="flex gap-3"><MapPin size={18} className="mt-0.5 flex-none text-brand" aria-hidden="true" /><span><strong>{o.city}{o.headquarters ? ' (head office)' : ''}</strong><br /><span className="text-muted">{[clean(o.address), o.country].filter(Boolean).join(', ')}</span></span></p>
              </address>
            ))}
          </aside>
        </div>
      </Section>
    </>
  );
}
