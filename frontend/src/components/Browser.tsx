'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { Project, Term } from '@/lib/types';
import { cx } from '@/lib/utils';
import { ProjectCard } from './cards';
import { EmptyState } from './ui';

const PAGE_SIZE = 9;

export function Pill({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full border px-4 text-[14px] font-semibold transition-colors duration-150',
        active ? 'border-brand bg-brand text-white' : 'border-[#b9b5b1] bg-white text-ink hover:border-brand hover:text-brand',
      )}
    >
      {children}
      {count !== undefined && <span className={cx('text-[12px] font-medium', active ? 'text-white/90' : 'text-muted')}>{count}</span>}
    </button>
  );
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1);
  const btn = 'flex h-11 min-w-11 items-center justify-center rounded-lg px-3 text-[15px] font-semibold';
  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-1">
      <button type="button" className={cx(btn, 'border border-line hover:border-brand hover:text-brand disabled:opacity-40')} disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={18} aria-hidden="true" /></button>
      {nums.map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)} aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined} className={cx(btn, n === page ? 'bg-brand text-white' : 'border border-line hover:border-brand hover:text-brand')}>{n}</button>
      ))}
      <button type="button" className={cx(btn, 'border border-line hover:border-brand hover:text-brand disabled:opacity-40')} disabled={page === pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={18} aria-hidden="true" /></button>
    </nav>
  );
}

function SearchField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="relative w-full md:max-w-xs">
      <label htmlFor="browser-q" className="sr-only">{label}</label>
      <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
      <input id="browser-q" type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} className="h-11 w-full rounded-lg border border-[#b9b5b1] bg-white pl-10 pr-3 text-[15px] placeholder:text-faint" />
    </div>
  );
}

/* ---------------- Projects ---------------- */
type View = 'all' | 'thematic' | 'geography' | 'case-studies';
const VIEWS: { id: View; label: string }[] = [
  { id: 'all', label: 'All projects' },
  { id: 'thematic', label: 'By thematic area' },
  { id: 'geography', label: 'By geography' },
  { id: 'case-studies', label: 'Featured case studies' },
];

export function ProjectBrowser({ projects, terms }: { projects: Project[]; terms: Term[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const urlView = (params.get('view') as View) || 'all';
  const [view, setView] = useState<View>(VIEWS.some((v) => v.id === urlView) ? urlView : 'all');
  const [term, setTerm] = useState<string>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (VIEWS.some((v) => v.id === urlView)) { setView(urlView); setTerm(''); setPage(1); }
  }, [urlView]);

  const kind = view === 'geography' ? 'geography' : 'thematic';
  const available = useMemo(() => {
    const ids = new Map<string, number>();
    for (const p of projects) for (const t of (kind === 'geography' ? p.geographies : p.thematicAreas) ?? []) ids.set(t._id, (ids.get(t._id) ?? 0) + 1);
    return terms.filter((t) => t.kind === kind && ids.has(t._id)).map((t) => ({ ...t, count: ids.get(t._id)! }));
  }, [projects, terms, kind]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return projects.filter((p) => {
      if (view === 'case-studies' && !p.caseStudy) return false;
      if (term) {
        const list = (view === 'geography' ? p.geographies : p.thematicAreas) ?? [];
        if (!list.some((t) => t._id === term)) return false;
      }
      if (needle) {
        const hay = `${p.title} ${p.summary ?? ''} ${p.client ?? ''} ${p.locationText ?? ''}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [projects, view, term, q]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const changeView = (v: View) => {
    setView(v); setTerm(''); setPage(1);
    router.replace(v === 'all' ? '/our-work/' : `/our-work/?view=${v}`, { scroll: false });
  };

  return (
    <div>
      <div role="group" aria-label="Project views" className="scroll-x -mx-4 mb-4 flex gap-2 px-4 pb-1 md:mx-0 md:px-0">
        {VIEWS.map((v) => <Pill key={v.id} active={view === v.id} onClick={() => changeView(v.id)}>{v.label}</Pill>)}
      </div>
      {(view === 'thematic' || view === 'geography') && (
        <div role="group" aria-label={view === 'thematic' ? 'Thematic areas' : 'Geographies'} className="scroll-x -mx-4 mb-4 flex gap-2 px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <Pill active={term === ''} onClick={() => { setTerm(''); setPage(1); }}>All</Pill>
          {available.map((t) => <Pill key={t._id} active={term === t._id} count={t.count} onClick={() => { setTerm(t._id); setPage(1); }}>{t.name}</Pill>)}
        </div>
      )}
      <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p aria-live="polite" className="text-[14px] text-muted">{filtered.length} {filtered.length === 1 ? 'project' : 'projects'}</p>
        <SearchField value={q} onChange={(v) => { setQ(v); setPage(1); }} label="Search projects" />
      </div>
      {shown.length ? (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => <li key={p._id}><ProjectCard project={p} /></li>)}
        </ul>
      ) : (
        <EmptyState icon={Search} title="No projects match">Try removing a filter or searching for a different word.</EmptyState>
      )}
      <Pagination page={current} pages={pages} onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
    </div>
  );
}
