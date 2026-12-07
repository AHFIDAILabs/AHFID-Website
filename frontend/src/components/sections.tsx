import { ArrowRight, Calendar, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import type { Stat as StatT } from '@/lib/types';
import { cld } from '@/lib/img';
import { clean } from '@/lib/utils';
import { Container, Eyebrow } from './ui';
import { Reveal } from './Reveal';

export { StatCards } from './StatCards';

interface FeatureContent {
  eyebrow?: string; heading?: string; body?: string; meta?: string;
  image?: string | { url: string; alt?: string } | null; ctaLabel?: string; ctaHref?: string;
}

/** Full-bleed charcoal feature (the AI in Health Summit). With a photo: photo background and scrim. Without: typographic. */
export function FeatureSection({ feature }: { feature?: FeatureContent | null }) {
  if (!feature?.heading) return null;
  const imageUrl = typeof feature.image === 'string' ? feature.image : feature.image?.url;
  const imageAlt = typeof feature.image === 'object' && feature.image ? feature.image.alt ?? '' : '';
  const meta = clean(feature.meta);
  const external = !!feature.ctaHref && /^https?:/.test(feature.ctaHref);

  return (
    <section aria-labelledby="feature-title" className="on-dark relative isolate overflow-hidden bg-ink-deep text-white">
      {imageUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cld(imageUrl, 1920, 'c_limit')} alt={imageAlt} loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-[rgba(22,22,22,0.8)]" aria-hidden="true" />
        </>
      )}
      <Container className="section-lg">
        <div className="grid items-end gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-7">
            <div className="flex gap-6">
              <span aria-hidden="true" className="hidden w-1 flex-none rounded bg-brand md:block" />
              <div>
                {feature.eyebrow && <Eyebrow>{feature.eyebrow}</Eyebrow>}
                <h2 id="feature-title" className="t-display mt-5 text-balance">{feature.heading}</h2>
                {clean(feature.body) && <p className="t-lead mt-7 max-w-2xl text-white/85">{feature.body}</p>}
                {feature.ctaLabel && feature.ctaHref && (
                  <div className="mt-10">
                    {external ? (
                      <a href={feature.ctaHref} target="_blank" rel="noopener noreferrer" data-magnetic className="btn btn-primary shadow-soft !min-h-12 !px-7 !text-[16px]">
                        {feature.ctaLabel}<ExternalLink size={16} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      <Link href={feature.ctaHref} data-magnetic className="btn btn-primary shadow-soft !min-h-12 !px-7 !text-[16px]">{feature.ctaLabel}<ArrowRight size={16} aria-hidden="true" /></Link>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Reveal>
          {meta && (
            <Reveal className="lg:col-span-5" delay={120}>
              <div className="on-light rounded-lg bg-white p-7 text-ink shadow-card md:p-9">
                <Calendar size={26} strokeWidth={1.75} className="mb-5 text-brand" aria-hidden="true" />
                <p className="t-eyebrow mb-3">Date and place</p>
                <p className="text-[24px] font-extrabold leading-tight tracking-tight md:text-[30px]">{meta}</p>
              </div>
            </Reveal>
          )}
        </div>
      </Container>
    </section>
  );
}
