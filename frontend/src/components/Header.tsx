'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ExternalLink, MapPin, Menu, Search, X } from 'lucide-react';
import { GALLERY_LINK, NAV, type NavItem } from '@/lib/nav';
import { cld } from '@/lib/img';
import { cx } from '@/lib/utils';
import type { Img } from '@/lib/types';
import { SearchPanel } from './SearchPanel';
import { SOCIAL_LABEL, SocialIcon, type SocialNetwork } from './SocialIcon';

type SocialLinks = Partial<Record<SocialNetwork, string | undefined>>;
const SOCIAL_ORDER: SocialNetwork[] = ['facebook', 'instagram', 'x', 'youtube'];

interface Props {
  logo?: Img | null;
  siteName: string;
  capabilities: { title: string; slug: string }[];
  cities?: string[];
  hasGallery?: boolean;
  social?: SocialLinks;
}

/** Row of social icons; only networks that have a URL in the CMS are shown. */
function SocialRow({ social, className, itemClass }: { social: SocialLinks; className?: string; itemClass: string }) {
  const links = SOCIAL_ORDER.filter((n) => social[n]);
  if (!links.length) return null;
  return (
    <ul className={className} aria-label="Social media">
      {links.map((n) => (
        <li key={n}>
          <a href={social[n]} target="_blank" rel="noopener noreferrer" className={itemClass} aria-label={`${SOCIAL_LABEL[n]} (opens in a new tab)`}>
            <SocialIcon network={n} className="size-[15px]" />
          </a>
        </li>
      ))}
    </ul>
  );
}

function itemChildren(item: NavItem, caps: Props['capabilities'], hasGallery = false) {
  if (item.dynamic === 'capabilities') {
    return caps.length
      ? caps.map((c) => ({ label: c.title, href: `/what-we-do/${c.slug}/` }))
      : [{ label: 'All capabilities', href: '/what-we-do/' }];
  }
  if (item.label === 'Knowledge hub' && hasGallery) return [...(item.children ?? []), GALLERY_LINK];
  return item.children ?? [];
}

export function Header({ logo, siteName, capabilities, cities = [], hasGallery = false, social = {} }: Props) {
  const pathname = usePathname() || '/';
  // True once the main bar is stuck to the top. Only the shadow depends on it: the header never changes height,
  // because a height change moves the page under the pointer and re-triggers the scroll handler (the "bounce").
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 'hover' menus close when the pointer leaves; 'click' menus (click, tap, keyboard) stay until dismissed.
  const openedBy = useRef<'hover' | 'click'>('hover');

  useEffect(() => {
    let frame = 0;
    // Hysteresis: switch on past 56px, off only below 24px, so hovering around one threshold cannot flicker.
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setStuck((s) => (s ? y > 24 : y > 56));
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  // Close everything when the route changes
  useEffect(() => {
    setOpen(null);
    setMobile(false);
    setSearchOpen(false);
  }, [pathname]);

  // Outside click + Escape close the mega-menu
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Lock scroll under the mobile overlay
  useEffect(() => {
    document.body.style.overflow = mobile ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobile]);

  const cancelClose = useCallback(() => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);
  const scheduleClose = useCallback(() => {
    cancelClose();
    if (openedBy.current === 'click') return;
    closeTimer.current = setTimeout(() => setOpen(null), 160);
  }, [cancelClose]);

  const isActive = (item: NavItem) => pathname.startsWith(item.href.replace(/\/$/, '')) && item.href !== '/';

  return (
    // md:-top-10 offsets the sticky position by the utility bar's height, so that bar scrolls away on its own
    // while the main bar stays pinned. Nothing changes size, which keeps scrolling steady in both directions.
    // The frosted layer is its own child (not backdrop-filter on the header) so the fixed mobile menu below keeps
    // the viewport as its containing block. The logo shrinks by transform only, so the header height never changes.
    <header className={cx('sticky top-0 z-40 border-b transition-[box-shadow,border-color,background-color] duration-300 md:-top-10', stuck ? 'border-transparent bg-white/0 shadow-[0_6px_24px_rgba(47,47,47,0.12)]' : 'border-line bg-white')}>
      <div aria-hidden="true" className={cx('header-frost', stuck && 'is-on')} />
      {/* Utility bar: slim charcoal strip with the locations and social links on the left */}
      <div className="on-dark hidden h-10 bg-ink-deep text-white md:block">
        <div className="container-page flex h-10 items-center justify-between gap-6 text-[12px] font-semibold tracking-[0.08em]">
          <div className="flex items-center gap-4">
            <p className="flex items-center gap-2 uppercase text-white/85">
              <MapPin size={13} aria-hidden="true" />
              {cities.length ? cities.join(' · ') : 'Abuja · Nairobi · Ottawa'}
            </p>
            {SOCIAL_ORDER.some((n) => social[n]) && <span aria-hidden="true" className="h-4 w-px bg-white/25" />}
            <SocialRow
              social={social}
              className="flex items-center"
              itemClass="flex size-8 items-center justify-center rounded text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            />
          </div>
          <ul className="flex items-center gap-1">
            <li>
              <a href="https://aiinhealthsummit.org" target="_blank" rel="noopener noreferrer" className="flex min-h-10 items-center gap-1.5 px-3 uppercase text-white/90 hover:text-white hover:underline">
                AI in Health Summit<ExternalLink size={12} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <a href="https://ai4sid.org" target="_blank" rel="noopener noreferrer" className="flex min-h-10 items-center gap-1.5 px-3 uppercase text-white/90 hover:text-white hover:underline">
                AI4SID<ExternalLink size={12} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <button type="button" onClick={() => setSearchOpen((v) => !v)} aria-expanded={searchOpen} aria-controls="site-search" className="flex min-h-10 items-center gap-1.5 px-3 uppercase text-white/90 hover:text-white hover:underline">
                <Search size={13} aria-hidden="true" />Search
              </button>
            </li>
          </ul>
        </div>
      </div>
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-20">
        <Link href="/" className={cx('flex-none origin-left transition-transform duration-300 motion-reduce:transition-none', stuck && 'scale-[0.86]')} aria-label={`${siteName} home`}>
          {logo?.url ? (
            // One CMS image drawn twice (base without the hat, and the hat on top) so the hat can be tossed: see .logo-wrap in
            // globals.css. The extra layers are decorative.
            <span className="logo-wrap">
              <span className="logo-patch" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cld(logo.url, 320)} width={logo.width || 200} height={logo.height || 80} alt={siteName} className="logo-base h-9 w-auto md:h-12" />
              <span className="logo-hat" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cld(logo.url, 320)} alt="" width={logo.width || 200} height={logo.height || 80} className="h-9 w-auto md:h-12" />
              </span>
              <span className="logo-stars" aria-hidden="true"><i /><i /><i /><i /></span>
            </span>
          ) : (
            <span className="text-[18px] font-extrabold text-ink">AHFID</span>
          )}
        </Link>

        <nav ref={navRef} aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => {
              const kids = itemChildren(item, capabilities, hasGallery);
              const expanded = open === item.label;
              const active = isActive(item);
              return (
                <li
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => { cancelClose(); if (open !== item.label) openedBy.current = 'hover'; setOpen(item.label); }}
                  onMouseLeave={scheduleClose}
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-haspopup="true"
                    aria-controls={`menu-${item.label.toLowerCase().replace(/[^a-z]+/g, '-')}`}
                    onClick={() => {
                      if (expanded && openedBy.current === 'click') { setOpen(null); return; }
                      openedBy.current = 'click';
                      setOpen(item.label);
                    }}
                    className={cx(
                      'flex min-h-11 items-center gap-1 whitespace-nowrap px-2 text-[14px] font-medium hover:text-brand xl:px-3 xl:text-[15px]',
                      active ? 'border-b-2 border-brand text-ink' : 'border-b-2 border-transparent text-ink',
                    )}
                  >
                    {item.label}
                    <ChevronDown size={14} aria-hidden="true" className={cx('transition-transform duration-150', expanded && 'rotate-180')} />
                  </button>
                  {expanded && (
                    <div id={`menu-${item.label.toLowerCase().replace(/[^a-z]+/g, '-')}`} className="menu-drop absolute left-0 top-full z-50 w-[300px] rounded-b-lg border border-line bg-white p-2 shadow-[0_12px_28px_rgba(70,70,70,0.14)]">
                      <ul>
                        <li>
                          <Link href={item.href} className="block rounded px-3 py-2.5 text-[14px] font-semibold text-ink hover:bg-surface hover:text-brand">
                            {item.label} overview
                          </Link>
                        </li>
                        {kids.map((c) => (
                          <li key={c.href}>
                            <Link href={c.href} className="block rounded px-3 py-2.5 text-[14px] text-ink hover:bg-surface hover:text-brand">
                              {c.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-expanded={searchOpen}
            aria-controls="site-search"
            aria-label="Search the site"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface hover:text-brand md:hidden"
          >
            <Search size={20} aria-hidden="true" />
          </button>
          <Link href="/get-involved/general-enquiries/" data-magnetic className="btn btn-primary shadow-soft hidden md:inline-flex">Contact us</Link>
          <button
            type="button"
            onClick={() => setMobile(true)}
            aria-label="Open menu"
            aria-expanded={mobile}
            className="flex h-11 w-11 items-center justify-center rounded text-ink hover:bg-surface lg:hidden"
          >
            <Menu size={24} aria-hidden="true" />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div id="site-search" className="menu-fade border-t border-line bg-white">
          <div className="container-page py-4">
            <SearchPanel onNavigate={() => setSearchOpen(false)} onClose={() => setSearchOpen(false)} autoFocus />
          </div>
        </div>
      )}

      {mobile && (
        <MobileNav hasGallery={hasGallery} capabilities={capabilities} onClose={() => setMobile(false)} logo={logo} siteName={siteName} social={social} />
      )}
    </header>
  );
}

function MobileNav({ capabilities, onClose, logo, siteName, hasGallery, social = {} }: { capabilities: Props['capabilities']; onClose: () => void; logo?: Img | null; siteName: string; hasGallery?: boolean; social?: SocialLinks }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Menu" className="drawer-in on-dark fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink-deep text-white">
      <div className="flex h-16 flex-none items-center justify-between px-4">
        <span className="sr-only">{siteName}</span>
        {logo?.url && (
          // eslint-disable-next-line @next/next/no-img-element
          <span className="rounded bg-white px-2 py-1"><img src={cld(logo.url, 240)} alt="" width={logo.width || 275} height={logo.height || 80} className="h-7 w-auto" /></span>
        )}
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded hover:bg-white/10">
          <X size={26} aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Mobile" className="flex-1 px-4 pb-10 pt-2">
        <ul>
          {NAV.map((item) => {
            const kids = itemChildren(item, capabilities, hasGallery);
            const isOpen = expanded === item.label;
            return (
              <li key={item.label} className="border-b border-white/15">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpanded(isOpen ? null : item.label)}
                  className="flex min-h-14 w-full items-center justify-between text-left text-[18px] font-semibold"
                >
                  {item.label}
                  <ChevronDown size={20} aria-hidden="true" className={cx('transition-transform duration-150', isOpen && 'rotate-180')} />
                </button>
                {isOpen && (
                  <ul className="pb-3 pl-3">
                    <li><Link href={item.href} onClick={onClose} className="block min-h-11 py-2.5 text-[15px] font-semibold text-white underline decoration-brand-light underline-offset-4">{item.label} overview</Link></li>
                    {kids.map((c) => (
                      <li key={c.href}><Link href={c.href} onClick={onClose} className="block min-h-11 py-2.5 text-[15px] text-white/90 hover:text-white">{c.label}</Link></li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <Link href="/get-involved/general-enquiries/" onClick={onClose} className="btn btn-primary mt-8 w-full">Contact us</Link>
        <SocialRow
          social={social}
          className="mt-8 flex items-center gap-2"
          itemClass="flex size-11 items-center justify-center rounded border border-white/25 text-white hover:bg-white/10"
        />
      </nav>
    </div>
  );
}
