'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle, BookOpen, Briefcase, Building2, FolderKanban, GraduationCap, Image as ImageIcon, Inbox, Layers, Mail, MessageSquareQuote,
  Plus, Users, Workflow, Wrench, type LucideIcon,
} from 'lucide-react';
import { api, qs } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { RESOURCES } from '@/lib/resources';
import { formatDateTime, type Doc } from '@/lib/types';
import { EmptyState, ErrorNote, Skeleton, StatusBadge, Tag } from '@/components/ui/ui';

interface Counts { total: number; published: number; draft: number; placeholder: number }
interface Overview {
  counts: Record<string, Counts>;
  enquiries: { new: number; total: number };
  subscribers: number;
  recentEnquiries: Doc[];
}
type Reason = 'draft' | 'review' | 'unconfirmed';
interface Attention { resource: string; doc: Doc; reasons: Reason[] }

const ORDER = ['projects', 'publications', 'people', 'capabilities', 'programmes', 'tools', 'partners', 'testimonials', 'jobs'];

const ICON: Record<string, LucideIcon> = {
  projects: FolderKanban, publications: BookOpen, people: Users, capabilities: Workflow, programmes: GraduationCap,
  tools: Wrench, partners: Building2, testimonials: MessageSquareQuote, jobs: Briefcase,
};

/** Donut of published versus not yet published, drawn from the live counts. */
function Ring({ value, total }: { value: number; total: number }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="relative h-36 w-36 flex-none" role="img" aria-label={`${value} of ${total} items published, ${pct} percent`}>
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="64" cy="64" r={R} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth="12" />
        <circle cx="64" cy="64" r={R} fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(pct / 100) * C} ${C}`} className="ring-draw" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold leading-none">{pct}%</span>
        <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/75">published</span>
      </div>
    </div>
  );
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

const list = (resource: string, params: Record<string, string | number>) =>
  api.get<Doc[]>(`/${resource}${qs({ all: 1, limit: 100, ...params })}`).then((r) => r.data);

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [attention, setAttention] = useState<Attention[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: ov } = await api.get<Overview>('/dashboard');
        if (cancelled) return;
        setData(ov);

        // Only ask for the lists the counts say are non-empty, filtered on the server.
        const found = new Map<string, Attention>();
        const add = (resource: string, docs: Doc[], reason: Reason) => {
          for (const doc of docs) {
            const key = `${resource}:${doc._id}`;
            const cur = found.get(key) || { resource, doc, reasons: [] };
            if (!cur.reasons.includes(reason)) cur.reasons.push(reason);
            found.set(key, cur);
          }
        };
        const jobs: Promise<void>[] = [];
        for (const k of ORDER) {
          const c = ov.counts[k];
          if (!c) continue;
          if (c.draft > 0) {
            jobs.push(list(k, { status: 'draft' }).then((d) => add(k, d, 'draft')));
            jobs.push(list(k, { status: 'review' }).then((d) => add(k, d, 'review')));
          }
          if (c.placeholder > 0) jobs.push(list(k, { isPlaceholder: 'true' }).then((d) => add(k, d, 'unconfirmed')));
        }
        // Pages are not part of the dashboard counts.
        jobs.push(list('pages', { isPlaceholder: 'true' }).then((d) => add('pages', d, 'unconfirmed')));
        jobs.push(list('pages', { status: 'draft' }).then((d) => add('pages', d, 'draft')));
        jobs.push(list('pages', { status: 'review' }).then((d) => add('pages', d, 'review')));
        await Promise.all(jobs);
        if (!cancelled) setAttention([...found.values()]);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (error) return <ErrorNote message={error} />;

  const totals = ORDER.reduce((t, k) => {
    const c = data?.counts[k];
    return c ? { total: t.total + c.total, published: t.published + c.published, draft: t.draft + c.draft, unconfirmed: t.unconfirmed + c.placeholder } : t;
  }, { total: 0, published: 0, draft: 0, unconfirmed: 0 });

  const kpis: { label: string; value?: number; href: string; sub: string; icon: LucideIcon }[] = [
    { label: 'New enquiries', value: data?.enquiries.new, href: '/enquiries', sub: data ? `${data.enquiries.total} received in total` : '', icon: Inbox },
    { label: 'Subscribers', value: data?.subscribers, href: '/newsletter', sub: 'Currently subscribed', icon: Mail },
    { label: 'Needs attention', value: attention?.length, href: '#attention', sub: 'Drafts, reviews and unconfirmed', icon: AlertCircle },
    { label: 'Content items', value: data ? totals.total : undefined, href: '/pages', sub: data ? `${totals.published} published` : '', icon: Layers },
  ];
  const quick: { label: string; href: string; icon: LucideIcon }[] = [
    { label: 'Project', href: '/projects/new', icon: FolderKanban },
    { label: 'Publication', href: '/publications/new', icon: BookOpen },
    { label: 'Testimonial', href: '/testimonials/new', icon: MessageSquareQuote },
    { label: 'Upload photos', href: '/media', icon: ImageIcon },
  ];
  const delay = (n: number) => ({ '--d': n }) as React.CSSProperties;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Welcome: one solid charcoal panel with the overall publishing picture */}
      <section aria-label="Overview" className="rise relative overflow-hidden rounded-2xl bg-ink p-6 text-white sm:p-8">
        <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-red" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white/70">{greeting()}</p>
            <h1 className="mt-1 text-3xl font-extrabold leading-tight">{user?.name || 'Welcome'}</h1>
            <p className="mt-3 text-[15px] text-white/80">
              {data
                ? <>{totals.published} of {totals.total} content items are live on the website. {totals.draft > 0 ? `${totals.draft} still in progress.` : 'Nothing is waiting to be finished.'}{totals.unconfirmed > 0 ? ` ${totals.unconfirmed} to confirm.` : ''}</>
                : 'Loading the latest figures.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {quick.map((q) => (
                <Link key={q.href} href={q.href} className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-[13px] font-semibold text-white hover:bg-white hover:text-ink">
                  {q.href === '/media' ? <q.icon className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
                  {q.label}
                </Link>
              ))}
            </div>
          </div>
          {data ? <Ring value={totals.published} total={totals.total} /> : <Skeleton className="h-36 w-36 rounded-full" />}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((c, i) => (
          <Link key={c.label} href={c.href} style={delay(i + 1)} className="rise card card-link flex items-center gap-4 p-4">
            <span aria-hidden className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-red-tint text-red"><c.icon className="h-6 w-6" /></span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold text-gray-mid">{c.label}</span>
              {c.value === undefined ? <Skeleton className="mt-1 h-7 w-14" /> : <span className="block text-3xl font-extrabold leading-tight text-charcoal">{c.value}</span>}
              <span className="block truncate text-xs text-gray-mid">{c.sub}</span>
            </span>
          </Link>
        ))}
      </div>

      <section className="rise card p-5 sm:p-6" style={delay(5)} aria-labelledby="content-h">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 id="content-h" className="text-lg font-extrabold">Content at a glance</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-gray-mid" aria-label="Key">
            <li className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-success" />Published</li>
            <li className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-warning" />In progress</li>
            <li className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-line" />Archived</li>
          </ul>
        </div>
        <ul className="divide-y divide-line">
          {ORDER.map((k, i) => {
            const c = data?.counts[k];
            const Icon = ICON[k] || Layers;
            const pct = (n: number) => (c && c.total ? `${(n / c.total) * 100}%` : '0%');
            return (
              <li key={k}>
                <Link href={`/${k}`} className="group flex items-center gap-4 py-3">
                  <span aria-hidden className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-surface text-charcoal group-hover:bg-red-tint group-hover:text-red"><Icon className="h-[18px] w-[18px]" /></span>
                  <span className="w-28 flex-none font-semibold group-hover:text-red sm:w-36">{RESOURCES[k].label}</span>
                  {c ? (
                    <>
                      <span className="flex h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-line" role="img" aria-label={`${c.published} published, ${c.draft} in progress, ${c.total - c.published - c.draft} archived`}>
                        <span className="bar-grow h-full bg-success" style={{ width: pct(c.published), ...delay(i) }} />
                        <span className="bar-grow h-full bg-warning" style={{ width: pct(c.draft), ...delay(i) }} />
                      </span>
                      <span className="flex w-44 flex-none items-center justify-end gap-2 whitespace-nowrap text-[13px] text-gray-mid">
                        {c.placeholder > 0 && <Tag tone="warn">{c.placeholder} to confirm</Tag>}
                        <span><span className="font-bold text-charcoal">{c.published}</span> / {c.total}</span>
                      </span>
                    </>
                  ) : <Skeleton className="h-3 flex-1" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section id="attention" aria-labelledby="att-h" className="card scroll-mt-20 p-5">
          <h2 id="att-h" className="mb-3 flex items-center gap-2 text-lg font-extrabold"><AlertCircle className="h-5 w-5 text-warning" aria-hidden />Needs attention</h2>
          {attention === null ? <Skeleton className="h-40" /> : attention.length === 0 ? <EmptyState title="Nothing waiting">No drafts, reviews or unconfirmed items.</EmptyState> : (
            <ul className="divide-y divide-line">
              {attention.slice(0, 25).map((a) => {
                const Icon = ICON[a.resource] || Layers;
                return (
                  <li key={`${a.resource}-${a.doc._id}`} className="flex items-center justify-between gap-3 py-2.5">
                    <span aria-hidden className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-surface"><Icon className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/${a.resource}/edit?id=${a.doc._id}`} className="block truncate font-semibold hover:text-red hover:underline">{String(a.doc[RESOURCES[a.resource].labelField] || '(untitled)')}</Link>
                      <p className="text-xs text-gray-mid">{RESOURCES[a.resource].label}</p>
                    </div>
                    <span className="flex shrink-0 gap-1.5">
                      {a.reasons.filter((r) => r !== 'unconfirmed').map((r) => <StatusBadge key={r} status={r} />)}
                      {a.reasons.includes('unconfirmed') && <Tag tone="warn">Unconfirmed</Tag>}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {attention && attention.length > 25 && <p className="mt-2 text-xs text-gray-mid">Showing 25 of {attention.length}.</p>}
        </section>

        <section aria-labelledby="enq-h" className="card p-5">
          <h2 id="enq-h" className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Inbox className="h-5 w-5 text-red" aria-hidden />Recent enquiries</h2>
          {!data ? <Skeleton className="h-40" /> : data.recentEnquiries.length === 0 ? <EmptyState title="No enquiries yet">Messages sent through the site&apos;s forms appear here.</EmptyState> : (
            <ul className="divide-y divide-line">
              {data.recentEnquiries.map((e) => (
                <li key={e._id}>
                  <Link href={`/enquiries/view?id=${e._id}`} className="group flex items-start gap-3 py-2.5">
                    <span aria-hidden className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{String(e.name || '?').slice(0, 1).toUpperCase()}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2"><span className="truncate font-semibold group-hover:text-red">{e.name}</span>{e.status === 'new' && <Tag tone="red">New</Tag>}</span>
                      <span className="block truncate text-gray-mid">{e.subject || e.message}</span>
                      <span className="block text-xs text-gray-mid">{formatDateTime(e.createdAt)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
