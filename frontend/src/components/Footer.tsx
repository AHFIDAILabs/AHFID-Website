import { SOCIAL_LABEL, SocialIcon, type SocialNetwork } from './SocialIcon';
import Link from 'next/link';
import { ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { cld } from '@/lib/img';
import { FOOTER_LEGAL, GALLERY_LINK, NAV } from '@/lib/nav';
import { clean } from '@/lib/utils';
import type { Settings } from '@/lib/types';
import { NewsletterForm } from './Forms';
import { InstallApp } from './Pwa';

const linkCls = 'inline-block min-h-8 py-1 text-[14px] text-white/85 underline-offset-4 hover:text-white hover:underline';

export function Footer({ settings, hasGallery = false }: { settings: Settings; capabilities?: { title: string; slug: string }[]; hasGallery?: boolean }) {
  const phones = settings.phones ?? [];
  const social = Object.entries(settings.social ?? {}).filter(([, v]) => v);
  const logo = settings.logoWhite;
  return (
    <footer data-spot className="on-dark relative bg-ink-deep text-white/90">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-brand" />
      <div className="container-page py-10 md:py-14">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-16">
          <div className="lg:col-span-6">
            {logo?.url ? (
              // The logo's letters are transparent cut-outs: this white version is used on charcoal.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cld(logo.url, 480)} width={logo.width || 1400} height={logo.height || 647} alt={settings.siteName || 'AHFID'} className="h-auto w-48 md:w-56" loading="lazy" />
            ) : (
              <p className="text-[28px] font-extrabold">AHFID</p>
            )}
            <p className="t-tagline mt-4 text-white/75">{settings.tagline || 'Value :: Impact :: Possibilities'}</p>
          </div>
          <div className="lg:col-span-6">
            <p className="text-[14px] font-bold text-white">News and publications, sent occasionally</p>
            <div className="mt-3 max-w-xl"><NewsletterForm /></div>
          </div>
        </div>

        <nav aria-label="Footer" className="mt-8 border-t border-white/15 pt-5 md:mt-10 md:pt-6">
          <ul className="flex flex-wrap gap-x-7 gap-y-1">
            {NAV.map((item) => (
              <li key={item.label}><Link href={item.href} className={linkCls}>{item.label}</Link></li>
            ))}
            {hasGallery && <li><Link href={GALLERY_LINK.href} className={linkCls}>{GALLERY_LINK.label}</Link></li>}
            <li><a href="https://aiinhealthsummit.org" target="_blank" rel="noopener noreferrer" className={linkCls}>AI in Health Summit<ExternalLink size={12} className="ml-1 inline" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a></li>
            <li><a href="https://ai4sid.org" target="_blank" rel="noopener noreferrer" className={linkCls}>AI4SID<ExternalLink size={12} className="ml-1 inline" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a></li>
          </ul>
        </nav>

        <div className="mt-6 flex flex-col gap-6 border-t border-white/15 pt-6 text-[14px] lg:flex-row lg:items-start lg:justify-between">
          <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:flex sm:flex-wrap sm:gap-x-10">
            {(settings.offices ?? []).map((o) => (
              <address key={o.city} className="not-italic max-sm:first:col-span-2">
                <p className="flex items-center gap-2 font-bold text-white"><MapPin size={15} aria-hidden="true" />{o.city}{o.headquarters ? ' (head office)' : ''}</p>
                {clean(o.address) && <p className="mt-1 max-w-[30ch] text-white/80">{[clean(o.address), o.country].filter(Boolean).join(', ')}</p>}
              </address>
            ))}
          </div>
          <div className="space-y-1">
            {settings.email && <p className="flex items-center gap-2"><Mail size={15} aria-hidden="true" /><a href={`mailto:${settings.email}`} className="underline-offset-4 hover:underline">{settings.email}</a></p>}
            {phones.map((p) => (
              <p key={p} className="flex items-center gap-2"><Phone size={15} aria-hidden="true" /><a href={`tel:${p.replace(/\s/g, '')}`} className="underline-offset-4 hover:underline">{p}</a></p>
            ))}
            {social.length > 0 && (
              <ul className="flex flex-wrap items-center gap-2 pt-2" aria-label="Social media">
                {social.map(([k, v]) => {
                  const known = k in SOCIAL_LABEL;
                  const label = known ? SOCIAL_LABEL[k as SocialNetwork] : k;
                  return (
                    <li key={k}>
                      <a href={v} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens in a new tab)`} className="flex min-h-10 min-w-10 items-center justify-center rounded border border-white/25 px-2 text-[13px] capitalize hover:bg-white/10">
                        {known ? <SocialIcon network={k as SocialNetwork} className="size-[17px]" /> : label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/15 pt-5 text-[13px] text-white/75 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Africa Hub for Innovation &amp; Development. All rights reserved.</p>
          <ul className="flex flex-wrap items-center gap-x-5">
            {FOOTER_LEGAL.map((l) => (
              <li key={l.href}><Link href={l.href} className="inline-block min-h-8 py-1 underline-offset-4 hover:text-white hover:underline">{l.label}</Link></li>
            ))}
            <li><InstallApp /></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
