'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useState } from 'react';
import { Download, ExternalLink, FileSearch, Search } from 'lucide-react';
import type { Publication } from '@/lib/types';
import { cx, formatDate } from '@/lib/utils';
import { fileKind, formatBytes, TYPE_CODE, TYPE_ORDER, TYPE_PLURAL, typeOf, yearOf } from '@/lib/library';
import { EmptyState, Tag } from './ui';

const selectCls = 'h-12 w-full rounded-lg border border-[#b9b5b1] bg-white px-4 text-[16px]';

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="t-label mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}

/**
 * Filterable, grouped document library. Everything is client-side from build data: no reload, no extra requests.
 * `lockedTypes` hides the Type select on a type page (the list is already limited to those types).
 */
export function Library({ pubs, lockedTypes = false }: { pubs: Publication[]; lockedTypes?: boolean }) {
  const uid = useId();
  const [type, setType] = useState('');
  const [year, setYear] = useState('');
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');

  // 300 ms debounce on the search box
  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim().toLowerCase()), 300);
    return () => clearTimeout(t);
  }, [input]);

  const types = useMemo(() => TYPE_ORDER.filter((t) => pubs.some((p) => typeOf(p) === t)), [pubs]);
  const years = useMemo(() => [...new Set(pubs.map(yearOf).filter((y): y is number => y !== null))].sort((a, b) => b - a), [pubs]);
  const hasUndated = useMemo(() => pubs.some((p) => yearOf(p) === null), [pubs]);

  const filtered = useMemo(() => pubs.filter((p) => {
    if (type && typeOf(p) !== type) return false;
    if (year === 'none' ? yearOf(p) !== null : year && String(yearOf(p)) !== year) return false;
    if (q) {
      const hay = `${p.title} ${p.summary ?? ''} ${(p.authors ?? []).join(' ')} ${(p.tags ?? []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }), [pubs, type, year, q]);

  const groups = useMemo(
    () => TYPE_ORDER.map((t) => ({ type: t, items: filtered.filter((p) => typeOf(p) === t) })).filter((g) => g.items.length),
    [filtered],
  );
  const filtering = !!(type || year || q);
  const reset = () => { setType(''); setYear(''); setInput(''); setQ(''); };

  if (!pubs.length) {
    return <EmptyState icon={FileSearch} title="No documents listed right now">Nothing has been published in this section yet.</EmptyState>;
  }

  const showType = !lockedTypes && types.length > 1;
  const showYear = years.length + (hasUndated ? 1 : 0) > 1;

  return (
    <div>
      <div className="rounded-lg bg-surface p-5 md:p-7">
        <div className={cx('grid gap-4', showType && showYear ? 'md:grid-cols-3' : showType || showYear ? 'md:grid-cols-2' : '')}>
          {showType && (
            <Field id={`${uid}-type`} label="Type">
              <select id={`${uid}-type`} value={type} onChange={(e) => setType(e.target.value)} className={selectCls}>
                <option value="">All types</option>
                {types.map((t) => <option key={t} value={t}>{TYPE_PLURAL[t]}</option>)}
              </select>
            </Field>
          )}
          {showYear && (
            <Field id={`${uid}-year`} label="Year">
              <select id={`${uid}-year`} value={year} onChange={(e) => setYear(e.target.value)} className={selectCls}>
                <option value="">All years</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
                {hasUndated && <option value="none">Undated</option>}
              </select>
            </Field>
          )}
          <Field id={`${uid}-q`} label="Search">
            <div className="relative">
              <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input id={`${uid}-q`} type="search" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Title, author or topic" autoComplete="off" className={cx(selectCls, 'pl-11 placeholder:text-faint')} />
            </div>
          </Field>
        </div>
      </div>

      <p aria-live="polite" className="mb-8 mt-6 text-[15px] text-muted">
        {filtered.length} {filtered.length === 1 ? 'document' : 'documents'}
        {groups.length > 0 && <> in {groups.length} {groups.length === 1 ? 'type' : 'types'}</>}
        {filtering && (
          <button type="button" onClick={reset} className="link ml-4 inline-flex min-h-11 items-center">Clear filters</button>
        )}
      </p>

      {groups.length === 0 ? (
        <EmptyState icon={FileSearch} title="No documents match">
          Try a different word, or <button type="button" onClick={reset} className="link">clear the filters</button>.
        </EmptyState>
      ) : (
        <div className="space-y-12">
          {groups.map((g) => (
            <section key={g.type} aria-labelledby={`${uid}-g-${g.type}`}>
              <div className="flex overflow-hidden rounded-t-lg">
                <span aria-hidden="true" className="flex w-16 flex-none items-center justify-center bg-brand text-[18px] font-extrabold text-white md:w-20 md:text-[22px]">{TYPE_CODE[g.type]}</span>
                <div className="on-dark flex flex-1 items-center justify-between gap-4 bg-ink-deep px-5 py-4 text-white md:px-7">
                  <h2 id={`${uid}-g-${g.type}`} className="text-[20px] font-extrabold leading-tight tracking-tight md:text-[26px]">{TYPE_PLURAL[g.type]}</h2>
                  <span className="flex-none text-[14px] font-semibold text-white/85">{g.items.length} {g.items.length === 1 ? 'document' : 'documents'}</span>
                </div>
              </div>
              <ol className="divide-y divide-line rounded-b-lg bg-white shadow-soft">
                {g.items.map((p, i) => <LibraryRow key={p._id} pub={p} n={i + 1} />)}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function LibraryRow({ pub, n }: { pub: Publication; n: number }) {
  const kind = fileKind(pub.file);
  const size = formatBytes(pub.file?.bytes);
  const date = formatDate(pub.date, { year: 'numeric', month: 'long' });
  const authors = (pub.authors ?? []).join(', ');
  const meta = [authors, date, kind && size ? `${kind}, ${size}` : kind].filter(Boolean).join(' · ');
  const tags = (pub.tags ?? []).slice(0, 4);

  return (
    <li className="grid gap-4 p-5 md:grid-cols-[44px_1fr_auto] md:items-start md:gap-6 md:p-7">
      <span aria-hidden="true" className="text-[15px] font-extrabold tabular-nums text-brand">{String(n).padStart(2, '0')}</span>
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap gap-2"><Tag tone="brand">{TYPE_CODE[typeOf(pub)]}</Tag>{tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>
        <h3 className="text-[19px] font-bold leading-snug tracking-tight md:text-[22px]">
          <Link href={`/knowledge-hub/${pub.slug}/`} className="hover:text-brand hover:underline hover:underline-offset-4">{pub.title}</Link>
        </h3>
        {meta && <p className="mt-2 text-[14px] text-muted">{meta}</p>}
        {pub.summary && <p className="mt-3 line-clamp-2 max-w-3xl text-[15px] text-muted">{pub.summary}</p>}
      </div>
      <div className="flex flex-wrap gap-2 md:justify-end">
        <Link href={`/knowledge-hub/${pub.slug}/`} aria-label={`Read ${pub.title}`} className="btn btn-secondary !min-h-11 !px-4">Read</Link>
        {pub.file?.url && (
          <a href={pub.file.url} download aria-label={`Download ${pub.title} (${kind ?? 'file'}${size ? `, ${size}` : ''})`} className="btn btn-primary !min-h-11 !px-4">
            <Download size={16} aria-hidden="true" />Download
          </a>
        )}
        {pub.externalUrl && (
          <a href={pub.externalUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${pub.title} at its source (opens in a new tab)`} className="btn btn-secondary !min-h-11 !px-4">
            Open<ExternalLink size={16} aria-hidden="true" />
          </a>
        )}
      </div>
    </li>
  );
}
