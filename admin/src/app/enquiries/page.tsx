'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { api, qs, type ListMeta } from '@/lib/api';
import { formatDateTime, type Doc } from '@/lib/types';
import { ENQUIRY_STATUS, ENQUIRY_TYPE } from '@/lib/enquiry';
import { EmptyState, ErrorNote, PageHeader, Pagination, Skeleton, Tag, useDebounced } from '@/components/ui/ui';

export default function EnquiriesPage() {
  const [rows, setRows] = useState<Doc[]>([]);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { setPage(1); }, [dq, status, type]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get<Doc[]>(`/enquiries${qs({ page, limit: 20, q: dq, status, type })}`)
      .then((r) => { if (!cancelled) { setRows(r.data); setMeta(r.meta || null); setError(''); } })
      .catch((e) => { if (!cancelled) setError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, dq, status, type]);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Enquiries" description="Messages sent through the site's forms. Notifications also go to the configured inbox." />
      <div className="mb-3 flex flex-wrap items-end gap-3 card p-3">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="enq-q" className="mb-1 block text-xs font-semibold">Search</label>
          <div className="relative"><Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-gray-light" aria-hidden />
            <input id="enq-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email, organisation or message" className="w-full rounded border border-line bg-white py-2 pl-8 pr-3 text-sm" /></div>
        </div>
        <div><label htmlFor="enq-status" className="mb-1 block text-xs font-semibold">Status</label>
          <select id="enq-status" value={status} onChange={(e) => setStatus(e.target.value)} className="rounded border border-line bg-white px-3 py-2 text-sm"><option value="">All</option>{Object.entries(ENQUIRY_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div><label htmlFor="enq-type" className="mb-1 block text-xs font-semibold">Form</label>
          <select id="enq-type" value={type} onChange={(e) => setType(e.target.value)} className="rounded border border-line bg-white px-3 py-2 text-sm"><option value="">All</option>{Object.entries(ENQUIRY_TYPE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      </div>
      {error && <ErrorNote message={error} />}
      <div className="overflow-x-auto card">
        <table className="w-full min-w-[640px] text-left">
          <caption className="sr-only">Enquiries</caption>
          <thead className="border-b border-line bg-surface text-[13px]"><tr>
            <th scope="col" className="px-3 py-2">From</th><th scope="col" className="px-3 py-2">Form</th><th scope="col" className="px-3 py-2">Message</th><th scope="col" className="px-3 py-2">Received</th><th scope="col" className="px-3 py-2">Status</th></tr></thead>
          <tbody>
            {loading && Array.from({ length: 6 }).map((_, i) => <tr key={i} className="border-b border-line"><td colSpan={5} className="px-3 py-3"><Skeleton className="h-5" /></td></tr>)}
            {!loading && rows.map((d) => (
              <tr key={d._id} className="border-b border-line last:border-0 hover:bg-surface/60">
                <td className="px-3 py-2.5 align-top"><Link href={`/enquiries/view?id=${d._id}`} className={d.status === 'new' ? 'font-bold hover:text-red hover:underline' : 'font-semibold hover:text-red hover:underline'}>{d.name}</Link><p className="text-xs text-gray-mid">{d.organisation || d.email}</p></td>
                <td className="px-3 py-2.5 align-top text-gray-mid">{ENQUIRY_TYPE[d.type] || d.type}</td>
                <td className="max-w-[320px] px-3 py-2.5 align-top text-gray-mid"><p className="line-clamp-2">{d.subject ? `${d.subject}: ` : ''}{d.message}</p></td>
                <td className="whitespace-nowrap px-3 py-2.5 align-top text-gray-mid">{formatDateTime(d.createdAt)}</td>
                <td className="px-3 py-2.5 align-top"><Tag tone={d.status === 'new' ? 'red' : 'neutral'}>{ENQUIRY_STATUS[d.status] || d.status}</Tag></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 && !error && <div className="p-4"><EmptyState title={q || status || type ? 'No matches' : 'No enquiries yet'}>{q || status || type ? 'Try a different search or clear the filters.' : 'Messages sent through the site’s forms appear here.'}</EmptyState></div>}
      </div>
      {meta && <div className="mt-3"><Pagination meta={meta} onPage={setPage} /></div>}
    </div>
  );
}
