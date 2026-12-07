import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import { Hero } from '@/components/Hero';
import { Section, SectionHead, Eyebrow, ButtonLink } from '@/components/ui';
import { CtaBanner, ProjectCard } from '@/components/cards';
import { StatCards, FeatureSection } from '@/components/sections';
import { Gallery } from '@/components/Gallery';
import { PartnerWallCompact } from '@/components/PartnerWall';
import { Testimonials } from '@/components/Testimonials';
import { CoreValues } from '@/components/CoreValues';
import { WhoWeAreFlow } from '@/components/WhoWeAreFlow';
import { PhotoRing } from '@/components/PhotoRing';
import { Reveal } from '@/components/Reveal';
import { getCapabilities, getPage, getPartners, getProjects, getSettings, getTestimonials } from '@/lib/api';
import { iconFor } from '@/lib/icons';
import { cld } from '@/lib/img';
import { clean, pageMeta } from '@/lib/utils';
import type { HeroSlide } from '@/lib/types';

export async function generateMetadata() {
  return pageMeta({
    title: 'Africa Hub for Innovation & Development (AHFID)',
    description: 'A locally led development and management consulting firm headquartered in Abuja, with offices in Nairobi and Ottawa.',
    path: '/',
  });
}

export default async function HomePage() {
  const [page, settings, caps, projects, partners, testimonials, galleryPage, approachPage] = await Promise.all([
    getPage('home'), getSettings(), getCapabilities(), getProjects(), getPartners(), getTestimonials(), getPage('gallery'), getPage('our-approach'),
  ]);
  const hasGalleryPage = Array.isArray(galleryPage?.content?.items) && galleryPage.content.items.length > 0;
  const c = page?.content ?? {};
  const slides: HeroSlide[] = (c.hero?.slides ?? []).filter((s: HeroSlide) => s.type !== 'video'); // hero is photographs only
  const about = c.about ?? {};
  const featuredHead = c.featured ?? {};
  const cta = c.cta ?? {};
  const gallery = c.gallery ?? {};
  const stats = (settings.stats ?? []).filter((s) => s.verified !== false);
  const mission = clean(settings.mission);
  const steps = Array.isArray(approachPage?.content?.steps) ? approachPage.content.steps : [];
  const outcomes = c.outcomes ?? undefined;
  const coreValues = settings.coreValues ?? [];
  const offices = settings.offices ?? [];
  const ringPhotos = ((Array.isArray(c.portrait?.photos) ? c.portrait.photos : []) as { src?: string; url?: string; alt: string; label?: string }[]).map((p) => ({ src: p.url ?? p.src ?? '', alt: p.alt, label: p.label })).filter((p) => p.src);
  const valuesBg = c.values?.background as { url?: string } | undefined;
  // Editors can pick the projects (and their order) in the admin; otherwise fall back to the flags on each project.
  const picked = (Array.isArray(featuredHead.projects) ? featuredHead.projects : [])
    .map((id: unknown) => projects.find((p) => p._id === (typeof id === 'string' ? id : (id as { _id?: string })?._id)))
    .filter(Boolean) as typeof projects;
  const caseStudies = (picked.length ? picked : projects.filter((p) => p.featured && p.caseStudy)).slice(0, 4);
  const [lead, ...rest] = caseStudies;
  const logos = partners.filter((p) => p.kind === 'client' || p.kind === 'funder');

  return (
    <>
      <Hero slides={slides} intervalMs={c.hero?.intervalMs} tagline={settings.tagline} text={c.heroText ?? { headline: settings.siteName }} />
      <StatCards stats={stats} />

      {/* Who we are: statement, mission and offices on the left; a ring of summit photographs on the right */}
      <Section lg>
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-6">
            <Eyebrow>{about.eyebrow || 'Who we are'}</Eyebrow>
            <h2 className="mt-4 max-w-xl text-balance text-[28px] font-extrabold leading-[1.14] tracking-[-0.02em] md:text-[34px]">{about.heading}</h2>
            {about.body && <p className="mt-5 max-w-xl text-[17px] leading-[1.65] text-muted">{about.body}</p>}
            {mission && (
              <figure className="mt-8 max-w-xl border-l-4 border-brand pl-5">
                <figcaption className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-brand">Our mission</figcaption>
                <p className="mt-2 text-[17px] font-medium leading-[1.6] text-ink">{mission}</p>
              </figure>
            )}
            {offices.length > 0 && (
              <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-3" aria-label="Offices">
                {offices.map((o) => (
                  <li key={o.city} className="flex items-center gap-2.5 text-[15px]">
                    <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#f6e4e5] text-brand"><MapPin size={18} strokeWidth={1.75} aria-hidden="true" /></span>
                    <span className="leading-tight"><strong className="block font-bold text-ink">{o.city}</strong><span className="text-[13px] text-muted">{o.headquarters ? `${o.country}, headquarters` : o.country}</span></span>
                  </li>
                ))}
              </ul>
            )}
            {about.linkHref && (
              <div className="mt-9"><ButtonLink href={about.linkHref.endsWith('/') ? about.linkHref : `${about.linkHref}/`} variant="secondary" className="!min-h-12 !px-7 !text-[16px]">{about.linkLabel || 'Learn more'}</ButtonLink></div>
            )}
          </Reveal>
          {ringPhotos.length >= 3 && (
            <Reveal className="lg:col-span-6" delay={120}>
              <PhotoRing photos={ringPhotos} />
            </Reveal>
          )}
        </div>
      </Section>


      {/* What we do (selector), how we work (rail), what partners get (ledger): three bands */}
      <WhoWeAreFlow
        capabilities={caps.filter((c2) => c2.slug).map((c2) => ({ _id: c2._id, title: c2.title, slug: c2.slug as string, icon: c2.icon, summary: c2.summary, competencies: c2.competencies }))}
        steps={steps}
        outcomes={outcomes}
      />

      {/* Core values: a real summit audience, greyscale under a flat dark overlay, so the wedges are the only colour */}
      {coreValues.length > 0 && (
        <section data-spot className="on-dark relative isolate overflow-hidden bg-ink-deep py-10 text-white md:py-12" aria-label="Core values">
          {valuesBg?.url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cld(valuesBg.url, 1920)} alt="" aria-hidden="true" loading="lazy" decoding="async" className="absolute inset-0 -z-20 h-full w-full scale-[1.08] object-cover [filter:grayscale(1)_blur(3px)]" />
          )}
          <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[rgba(31,31,31,0.84)]" />
          <div className="container-page">
            <Reveal className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <Eyebrow>Who we are</Eyebrow>
              <h2 className="text-[26px] font-extrabold leading-tight text-white md:text-[32px]">Our core values</h2>
            </Reveal>
            <div className="mt-6"><CoreValues values={coreValues} tone="dark" /></div>
          </div>
        </section>
      )}

      {/* Featured projects (surface): one lead card and three compact ones */}
      {lead && (
        <Section tone="surface" lg>
          <SectionHead
            eyebrow={featuredHead.eyebrow || 'Featured projects'}
            title={featuredHead.heading || 'Selected case studies'}
            action={<ButtonLink href="/our-work/" variant="secondary">{clean(featuredHead.buttonLabel) || 'View all projects'}</ButtonLink>}
          />
          <div className="grid gap-5 lg:grid-cols-12 lg:gap-8">
            <Reveal className="lg:col-span-7"><ProjectCard project={lead} variant="lead" /></Reveal>
            {rest.length > 0 && (
              <ul className="grid gap-5 lg:col-span-5 lg:grid-rows-3 lg:gap-6">
                {rest.map((p, i) => <Reveal as="li" key={p._id} delay={(i + 1) * 80}><ProjectCard project={p} variant="compact" /></Reveal>)}
              </ul>
            )}
          </div>
        </Section>
      )}

      <FeatureSection feature={c.feature} />

      {Array.isArray(gallery.items) && gallery.items.length > 0 && (
        <Section lg>
          <SectionHead
            eyebrow={gallery.eyebrow}
            title={gallery.heading || 'Our work in pictures'}
            action={hasGalleryPage ? <ButtonLink href="/gallery/" variant="secondary">View all photos</ButtonLink> : undefined}
          />
          <Reveal><Gallery items={gallery.items} /></Reveal>
        </Section>
      )}

      {logos.length > 0 && (
        <Section tone="charcoal" lg>
          <h2 className="mb-12 text-center text-[28px] font-extrabold leading-tight tracking-tight md:text-[40px]">Organisations we have worked with</h2>
          <Reveal><PartnerWallCompact partners={partners} /></Reveal>
        </Section>
      )}

      {testimonials.length > 0 && (
        <Section><Reveal><Testimonials items={testimonials} /></Reveal></Section>
      )}

      <CtaBanner
        text={clean(cta.text) || 'Tell us what you are working on.'}
        label={cta.label || 'Partner with us'}
        href={cta.href ? (cta.href.endsWith('/') ? cta.href : `${cta.href}/`) : '/get-involved/partner-with-us/'}
        images={Array.isArray(cta.images) ? cta.images : undefined}
      />
    </>
  );
}
