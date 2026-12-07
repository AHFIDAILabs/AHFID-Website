'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen, Briefcase, Building2, FileText, FolderKanban, Image as ImageIcon, Inbox, LayoutDashboard, LogOut,
  Mail, Menu, Wrench, MessageSquareQuote, Settings, Tags, UserCog, Users, X, Workflow, GraduationCap, KeyRound, ExternalLink,
} from 'lucide-react';
import { api, qs, SITE_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cx, Skeleton } from './ui/ui';
import { InstallApp } from './PwaManager';

interface NavItem { href: string; label: string; icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>; adminOnly?: boolean; badge?: number }

const Brand = ({ logo }: { logo: string }) => (
  <div className="shrink-0 px-5 py-6">
    {logo ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logo} alt="AHFID" className="h-11 w-auto max-w-[170px]" />
    ) : <p className="text-lg font-extrabold leading-tight text-white">AHFID</p>}
    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white/80"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-red-light" />Website admin</p>
  </div>
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, ready, logout, isAdmin } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [newEnquiries, setNewEnquiries] = useState(0);
  const [logo, setLogo] = useState<string>('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setOpen(false); setMenu(false); }, [pathname]);
  useEffect(() => {
    if (!user) return;
    api.get<unknown[]>(`/enquiries${qs({ status: 'new', limit: 1 })}`).then((r) => setNewEnquiries(r.meta?.total || 0)).catch(() => undefined);
  }, [user, pathname]);
  useEffect(() => {
    if (!user) return;
    api.get<{ logoWhite?: { url?: string } }>('/settings').then((r) => setLogo(r.data.logoWhite?.url || '')).catch(() => undefined);
  }, [user]);
  useEffect(() => {
    const out = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener('mousedown', out);
    return () => document.removeEventListener('mousedown', out);
  }, []);

  if (pathname === '/login') return <>{children}</>;
  if (!ready || !user) {
    return <div className="flex min-h-screen items-center justify-center" role="status"><Skeleton className="h-8 w-48" /><span className="sr-only">Loading</span></div>;
  }

  const groups: { title: string; items: NavItem[] }[] = [
    { title: 'Overview', items: [{ href: '/', label: 'Dashboard', icon: LayoutDashboard }] },
    { title: 'Content', items: [
      { href: '/pages', label: 'Pages', icon: FileText },
      { href: '/projects', label: 'Projects', icon: FolderKanban },
      { href: '/capabilities', label: 'Capabilities', icon: Workflow },
      { href: '/publications', label: 'Publications', icon: BookOpen },
      { href: '/people', label: 'People', icon: Users },
      { href: '/programmes', label: 'Programmes', icon: GraduationCap },
      { href: '/tools', label: 'Tools', icon: Wrench },
      { href: '/partners', label: 'Partners', icon: Building2 },
      { href: '/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
      { href: '/jobs', label: 'Careers', icon: Briefcase },
      { href: '/terms', label: 'Taxonomy', icon: Tags },
    ] },
    { title: 'Inbox', items: [
      { href: '/enquiries', label: 'Enquiries', icon: Inbox, badge: newEnquiries },
      { href: '/newsletter', label: 'Newsletter', icon: Mail },
    ] },
    { title: 'Site', items: [
      { href: '/media', label: 'Media library', icon: ImageIcon },
      { href: '/settings', label: 'Site settings', icon: Settings },
      { href: '/users', label: 'Users', icon: UserCog, adminOnly: true },
    ] },
  ];

  const section = groups.flatMap((g) => g.items).find((i) => (i.href === '/' ? pathname === '/' : pathname === i.href || pathname.startsWith(`${i.href}/`)))?.label ?? 'Website admin';
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

  const nav = (
    <nav aria-label="Main" className="space-y-6 px-3 pb-6">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">{g.title}</p>
          <ul className="space-y-0.5">
            {g.items.filter((i) => !i.adminOnly || isAdmin).map((i) => (
              <li key={i.href}>
                <Link href={i.href} aria-current={isActive(i.href) ? 'page' : undefined}
                  className={cx('relative flex items-center gap-3 rounded-lg px-3 py-2 font-medium transition-colors', isActive(i.href) ? 'bg-white/10 text-white' : 'text-white/75 hover:bg-white/5 hover:text-white')}>
                  {isActive(i.href) && <span aria-hidden className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-red" />}
                  <i.icon className={cx('h-[18px] w-[18px] shrink-0', isActive(i.href) && 'text-red-light')} aria-hidden />
                  <span className="flex-1">{i.label}</span>
                  {!!i.badge && <span className="rounded-full bg-red px-2 text-xs font-semibold text-white"><span className="sr-only">{i.badge} new: </span>{i.badge}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[200] focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to main content</a>

      {/* Desktop sidebar */}
      <aside className="hidden bg-ink text-white lg:block">
        <div className="sticky top-0 flex h-screen flex-col">
          <Brand logo={logo} />
          <div className="min-h-0 flex-1 overflow-y-auto">{nav}</div>
          <div className="shrink-0 border-t border-white/10 pt-3 empty:hidden"><InstallApp /></div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" aria-label="Close navigation" className="absolute inset-0 bg-charcoal/60" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-[284px] flex-col bg-ink text-white shadow-xl">
            <div className="flex shrink-0 items-start justify-between">
              <Brand logo={logo} />
              <button type="button" aria-label="Close navigation" className="m-4 rounded p-1 hover:bg-white/10" onClick={() => setOpen(false)}><X className="h-5 w-5" aria-hidden /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">{nav}</div>
            <div className="shrink-0 border-t border-white/10 pt-3 empty:hidden"><InstallApp /></div>
          </div>
        </div>
      )}

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-white/90 px-4 py-2.5 backdrop-blur sm:px-6">
          <button type="button" className="rounded p-1.5 hover:bg-line lg:hidden" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu className="h-5 w-5" aria-hidden /></button>
          <p className="hidden text-[15px] font-bold text-charcoal sm:block">{section}</p>
          <a href={SITE_URL} target="_blank" rel="noreferrer" className="hidden items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 font-semibold text-charcoal hover:border-red hover:text-red sm:ml-auto sm:mr-3 sm:inline-flex">View public site <ExternalLink className="h-4 w-4" aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
          <div ref={menuRef} className="relative ml-auto sm:ml-0">
            <button type="button" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-surface">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-sm font-bold text-white ring-2 ring-red/30" aria-hidden>{user.name.slice(0, 1).toUpperCase()}</span>
              <span className="hidden text-left sm:block"><span className="block font-semibold leading-tight">{user.name}</span><span className="block text-xs capitalize text-gray-mid">{user.role}</span></span>
            </button>
            {menu && (
              <div role="menu" className="absolute right-0 mt-1 w-56 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
                <div className="border-b border-line px-3 py-2"><p className="truncate font-semibold">{user.name}</p><p className="truncate text-xs text-gray-mid">{user.email}</p></div>
                <Link role="menuitem" href="/account" className="flex items-center gap-2 px-3 py-2 hover:bg-surface"><KeyRound className="h-4 w-4" aria-hidden /> My account</Link>
                <button role="menuitem" type="button" onClick={logout} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-surface"><LogOut className="h-4 w-4" aria-hidden /> Sign out</button>
              </div>
            )}
          </div>
        </header>
        <main id="main" className="px-4 py-7 sm:px-8" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}

