'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, ArrowUpDown, Plus, Search } from 'lucide-react';
import { api, qs, type ListMeta } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { RESOURCES } from '@/lib/resources';
import { formatDate, STATUSES, STATUS_LABEL, type Doc, type Status } from '@/lib/types';
import { Button, EmptyState, ErrorNote, PageHeader, Pagination, Skeleton, StatusBadge, Tag, cx, useConfirm, useDebounced, useToast } from './ui/ui';

export function ResourceList({ resource }: { resource: string }) {
  const cfg = RESOURCES[resource];
  const { isAdmin } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();

  const [q, setQ] = useState('');
  const dq = useDebounced(q, 300);
  const [status, setStatus] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState(cfg.defaultSort);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Doc[]>([]);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [reload, setReload] = useState(0);

  // Reset paging when criteria change
  useEffect(() => { setPage(1); }, [dq, status, filters, sort]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api.get<Doc[]>(`/${cfg.key}${qs({ all: 1, page, limit: 20, q: dq, sort, status: cfg.publishable ? status : '', ...filters })}`)
      .then((r) => { if (!cancelled) { setRows(r.data); setMeta(r.meta || null); setSelected(new Set()); } })
      .catch((e) => { if (!cancelled) setError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [cfg.key, cfg.publishable, page, dq, sort, status, filters, reload]);

  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r._id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r._id)));
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const sortBy = (key?: string) => {
    if (!key) return;
    setSort(sort === key ? `-${key}` : key);
  };

  async function bulkStatus(s: Status) {
    setBulkBusy(true);
    const ids = [...selected];
    const results = await Promise.allSettled(ids.map((id) => api.patch(`/${cfg.key}/${id}/status`, { status: s })));
    const failed = results.filter((r) => r.status === 'rejected').length;
    setBulkBusy(false);
    toast(failed ? 'error' : 'success', failed ? `${ids.length - failed} updated, ${failed} failed` : `${ids.length} set to ${STATUS_LABEL[s].toLowerCase()}`);
    setReload((n) => n + 1);
  }
  async function bulkDelete() {
    const ids = [...selected];
    const ok = await confirm({ title: `Delete ${ids.length} ${ids.length === 1 ? cfg.singular : cfg.label.toLowerCase()}?`, body: <p>They will be permanently deleted. This cannot be undone.</p>, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    setBulkBusy(true);
    const results = await Promise.allSettled(ids.map((id) => api.del(`/${cfg.key}/${id}`)));
    const failed = results.filter((r) => r.status === 'rejected').length;
    setBulkBusy(false);
    toast(failed ? 'error' : 'success', failed ? `${ids.length - failed} deleted, ${failed} failed` : `Deleted ${ids.length}`);
    setReload((n) => n + 1);
  }

  const selectable = cfg.publishable || isAdmin;
  const colCount = cfg.columns.length + (selectable ? 2 : 1) + (cfg.publishable ? 1 : 0);
  const primary = cfg.columns.find((c) => c.primary) || cfg.columns[0];
  const hasFilters = !!q || !!status || Object.values(filters).some(Boolean);
  const sortKey = sort.replace(/^-/, '');
  const desc = sort.startsWith('-');

  const statusOptions = useMemo(() => STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })), []);

  const cell = useCallback((c: (typeof cfg.columns)[number], d: Doc) => (c.render ? c.render(d) : d[c.key] ?? ''), [cfg]);

  return (
    <div>
      <PageHeader
        title={cfg.label}
        description={cfg.description}
        actions={<Link href={`/${cfg.key}/new`} className="inline-flex items-center gap-2 rounded bg-red px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-mid"><Plus className="h-4 w-4" aria-hidden /> New {cfg.singular}</Link>}
      />

      <div className="mb-3 flex flex-wrap items-end gap-3 card p-3">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="list-q" className="mb-1 block text-xs font-semibold">Search</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-gray-light" aria-hidden />
            <input id="list-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${cfg.label.toLowerCase()}`} className="w-full rounded border border-line bg-white py-2 pl-8 pr-3 text-sm" />
          </div>
        </div>
        {cfg.publishable && (
          <div>
            <label htmlFor="list-status" className="mb-1 block text-xs font-semibold">Status</label>
            <select id="list-status" value={status} onChange={(e) => setStatus(e.target.value)} className="rounded border border-line bg-white px-3 py-2 text-sm">
              <option value="">All statuses</option>
              {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        )}
        {cfg.filters?.map((f) => (
          <div key={f.name}>
            <label htmlFor={`list-${f.name}`} className="mb-1 block text-xs font-semibold">{f.label}</label>
            <select id={`list-${f.name}`} value={filters[f.name] || ''} onChange={(e) => setFilters({ ...filters, [f.name]: e.target.value })} className="rounded border border-line bg-white px-3 py-2 text-sm">
              <option value="">All</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        ))}
        {hasFilters && <Button variant="ghost" onClick={() => { setQ(''); setStatus(''); setFilters({}); }}>Clear filters</Button>}
      </div>

      {selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-red/30 bg-red-tint px-3 py-2" role="region" aria-label="Bulk actions">
          <span className="font-semibold">{selected.size} selected</span>
          {cfg.publishable && (
            <>
              <Button net size="sm" disabled={bulkBusy} onClick={() => bulkStatus('draft')}>Move to draft</Button>
              <Button net size="sm" disabled={bulkBusy} onClick={() => bulkStatus('review')}>Send for review</Button>
              <Button net size="sm" disabled={bulkBusy || !isAdmin} title={isAdmin ? undefined : 'Only administrators can publish'} onClick={() => bulkStatus('published')}>Publish</Button>
              <Button net size="sm" disabled={bulkBusy} onClick={() => bulkStatus('archived')}>Archive</Button>
            </>
          )}
          {isAdmin && <Button size="sm" variant="danger" disabled={bulkBusy} onClick={bulkDelete}>Delete</Button>}
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear selection</Button>
        </div>
      )}

      {error && <ErrorNote message={error} />}

      <div className="overflow-x-auto card">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <caption className="sr-only">{cfg.label}</caption>
          <thead className="border-b border-line bg-surface text-[13px]">
            <tr>
              {selectable && <th scope="col" className="w-10 px-3 py-2"><input type="checkbox" aria-label="Select all rows" checked={allSelected} onChange={toggleAll} className="h-4 w-4 accent-[#aa1f29]" /></th>}
              {cfg.columns.map((c) => (
                <th key={c.key} scope="col" aria-sort={c.sort && sortKey === c.sort ? (desc ? 'descending' : 'ascending') : undefined} className="px-3 py-2 font-semibold">
                  {c.sort ? (
                    <button type="button" onClick={() => sortBy(c.sort)} className="inline-flex items-center gap-1 hover:text-red">
                      {c.label}
                      {sortKey === c.sort ? (desc ? <ArrowDown className="h-3.5 w-3.5" aria-hidden /> : <ArrowUp className="h-3.5 w-3.5" aria-hidden />) : <ArrowUpDown className="h-3.5 w-3.5 text-gray-light" aria-hidden />}
                    </button>
                  ) : c.label}
                </th>
              ))}
              {cfg.publishable && <th scope="col" className="px-3 py-2 font-semibold">Status</th>}
              <th scope="col" className="px-3 py-2 font-semibold">
                <button type="button" onClick={() => sortBy('updatedAt')} className="inline-flex items-center gap-1 hover:text-red">
                  Updated {sortKey === 'updatedAt' ? (desc ? <ArrowDown className="h-3.5 w-3.5" aria-hidden /> : <ArrowUp className="h-3.5 w-3.5" aria-hidden />) : <ArrowUpDown className="h-3.5 w-3.5 text-gray-light" aria-hidden />}
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: 6 }).map((_, i) => (
              <tr key={i} className="border-b border-line last:border-0"><td colSpan={colCount} className="px-3 py-3"><Skeleton className="h-5" /></td></tr>
            ))}
            {!loading && rows.map((d) => (
              <tr key={d._id} className={cx('border-b border-line last:border-0 hover:bg-surface/60', selected.has(d._id) && 'bg-red-tint/50')}>
                {selectable && <td className="px-3 py-2.5"><input type="checkbox" aria-label={`Select ${d[cfg.labelField]}`} checked={selected.has(d._id)} onChange={() => toggle(d._id)} className="h-4 w-4 accent-[#aa1f29]" /></td>}
                {cfg.columns.map((c) => (
                  <td key={c.key} className="px-3 py-2.5 align-top">
                    {c === primary ? (
                      <div>
                        <Link href={`/${cfg.key}/edit?id=${d._id}`} className="font-semibold text-charcoal hover:text-red hover:underline">{String(cell(c, d) || '(untitled)')}</Link>
                        {d.isPlaceholder && <span className="ml-2"><Tag tone="warn">Unconfirmed</Tag></span>}
                      </div>
                    ) : <span className="text-gray-mid">{String(cell(c, d))}</span>}
                  </td>
                ))}
                {cfg.publishable && <td className="px-3 py-2.5 align-top"><StatusBadge status={d.status} /></td>}
                <td className="whitespace-nowrap px-3 py-2.5 align-top text-gray-mid">{formatDate(d.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 && !error && (
          <div className="p-4">
            <EmptyState title={hasFilters ? 'No matches' : `No ${cfg.label.toLowerCase()} yet`}>
              {hasFilters ? 'Try a different search or clear the filters.' : <>Create the first {cfg.singular} to get started.</>}
            </EmptyState>
          </div>
        )}
      </div>
      {meta && <div className="mt-3"><Pagination meta={meta} onPage={setPage} /></div>}
    </div>
  );
}
