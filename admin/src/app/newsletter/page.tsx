'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api, qs, type ListMeta } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, type Doc } from '@/lib/types';
import { Button, EmptyState, ErrorNote, PageHeader, Pagination, Skeleton, Tag, useConfirm, useToast } from '@/components/ui/ui';

export default function NewsletterPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState<Doc[]>([]);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const r = await api.get<Doc[]>(`/newsletter${qs({ page: p, limit: 50 })}`);
      setRows(r.data);
      setMeta(r.meta || null);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(page); }, [page, load]);

  async function setStatus(d: Doc, status: 'subscribed' | 'unsubscribed') {
    try {
      await api.put(`/newsletter/${d._id}`, { status });
      toast('success', status === 'subscribed' ? 'Resubscribed' : 'Unsubscribed');
      load(page);
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }
  async function remove(d: Doc) {
    const ok = await confirm({ title: 'Delete this subscriber?', body: <p>{d.email} will be removed from the list permanently.</p>, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    try {
      await api.del(`/newsletter/${d._id}`);
      toast('success', 'Deleted');
      load(page);
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }

  async function exportCsv() {
    setExporting(true);
    try {
      const all: Doc[] = [];
      let p = 1;
      let pages = 1;
      do {
        const r = await api.get<Doc[]>(`/newsletter${qs({ page: p, limit: 200 })}`);
        all.push(...r.data);
        pages = r.meta?.pages || 1;
        p++;
      } while (p <= pages);
      // Quote every field and neutralise spreadsheet formulas.
      const cell = (v: unknown) => {
        let s = String(v ?? '');
        if (/^[=+\-@]/.test(s)) s = `'${s}`;
        return `"${s.replace(/"/g, '""')}"`;
      };
      const rowsCsv = all.map((d) => [d.email, d.name, d.status, d.createdAt ? new Date(d.createdAt).toISOString().slice(0, 10) : ''].map(cell).join(','));
      const csv = ['email,name,status,subscribed_on', ...rowsCsv].join('\r\n');
      const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `ahfid-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast('success', `Exported ${all.length} subscribers`);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Newsletter"
        description="People who subscribed through the site's sign-up form."
        actions={<Button net onClick={exportCsv} disabled={exporting || !meta?.total}><Download className="h-4 w-4" aria-hidden /> {exporting ? 'Exporting…' : 'Export CSV'}</Button>}
      />
      {error && <ErrorNote message={error} />}
      <div className="overflow-x-auto card">
        <table className="w-full min-w-[560px] text-left">
          <caption className="sr-only">Newsletter subscribers</caption>
          <thead className="border-b border-line bg-surface text-[13px]">
            <tr>
              <th scope="col" className="px-3 py-2">Email</th><th scope="col" className="px-3 py-2">Name</th>
              <th scope="col" className="px-3 py-2">Status</th><th scope="col" className="px-3 py-2">Joined</th>
              <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: 5 }).map((_, i) => <tr key={i} className="border-b border-line"><td colSpan={5} className="px-3 py-3"><Skeleton className="h-5" /></td></tr>)}
            {!loading && rows.map((d) => (
              <tr key={d._id} className="border-b border-line last:border-0">
                <td className="px-3 py-2.5 font-semibold">{d.email}</td>
                <td className="px-3 py-2.5 text-gray-mid">{d.name || ''}</td>
                <td className="px-3 py-2.5"><Tag tone={d.status === 'subscribed' ? 'neutral' : 'warn'}>{d.status === 'subscribed' ? 'Subscribed' : 'Unsubscribed'}</Tag></td>
                <td className="whitespace-nowrap px-3 py-2.5 text-gray-mid">{formatDate(d.createdAt)}</td>
                <td className="px-3 py-2.5 text-right">
                  <span className="inline-flex gap-1">
                    <Button net size="sm" onClick={() => setStatus(d, d.status === 'subscribed' ? 'unsubscribed' : 'subscribed')}>{d.status === 'subscribed' ? 'Unsubscribe' : 'Resubscribe'}</Button>
                    {isAdmin && <Button size="sm" variant="danger" onClick={() => remove(d)} aria-label={`Delete ${d.email}`}>Delete</Button>}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 && !error && <div className="p-4"><EmptyState title="No subscribers yet">Sign-ups from the site appear here.</EmptyState></div>}
      </div>
      {meta && <div className="mt-3"><Pagination meta={meta} onPage={setPage} /></div>}
    </div>
  );
}
