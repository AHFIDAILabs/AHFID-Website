'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Mail, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ENQUIRY_STATUS, ENQUIRY_TYPE } from '@/lib/enquiry';
import { formatDateTime, type Doc } from '@/lib/types';
import { inputCls } from '@/components/form/fields';
import { Button, EmptyState, ErrorNote, PageHeader, Skeleton, Tag, cx, useConfirm, useDirtyFlag, useToast } from '@/components/ui/ui';

export function EnquiryView() {
  const id = useSearchParams().get('id');
  const router = useRouter();
  const { isAdmin } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { setDirty } = useDirtyFlag();
  const [doc, setDoc] = useState<Doc | null>(null);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get<Doc>(`/enquiries/${id}`);
        if (cancelled) return;
        // Opening a new enquiry marks it as read.
        if (data.status === 'new') {
          try {
            const r = await api.put<Doc>(`/enquiries/${id}`, { status: 'read' });
            data.status = r.data.status;
          } catch {
            /* leave as new */
          }
        }
        setDoc(data);
        setNotes(data.internalNotes || '');
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const notesDirty = !!doc && notes !== (doc.internalNotes || '');
  useEffect(() => { setDirty(notesDirty); return () => setDirty(false); }, [notesDirty, setDirty]);

  async function update(body: Record<string, string>, message: string) {
    if (!doc) return;
    setBusy(true);
    try {
      const { data } = await api.put<Doc>(`/enquiries/${doc._id}`, body);
      setDoc({ ...doc, ...data });
      toast('success', message);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!doc) return;
    const ok = await confirm({ title: 'Delete this enquiry?', body: <p>The message from {doc.name} will be permanently deleted.</p>, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    try {
      await api.del(`/enquiries/${doc._id}`);
      toast('success', 'Deleted enquiry');
      setDirty(false);
      router.replace('/enquiries');
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }

  if (!id) return <EmptyState title="No enquiry selected">Open one from the list.</EmptyState>;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/enquiries" className="mb-3 inline-flex items-center gap-1 text-gray-mid hover:text-red"><ArrowLeft className="h-4 w-4" aria-hidden /> Enquiries</Link>
      {error ? <ErrorNote message={error} /> : !doc ? <Skeleton className="h-64" /> : (
        <>
          <PageHeader
            title={doc.name}
            description={<span>{ENQUIRY_TYPE[doc.type] || doc.type} form · {formatDateTime(doc.createdAt)}</span>}
            actions={
              <>
                <a href={`mailto:${doc.email}?subject=${encodeURIComponent('Re: ' + (doc.subject || 'Your message to AHFID'))}`} className="inline-flex items-center gap-2 rounded border border-line bg-white px-3.5 py-2 text-sm font-semibold hover:bg-surface">
                  <Mail className="h-4 w-4" aria-hidden /> Reply by email
                </a>
                {isAdmin && <Button variant="danger" onClick={remove}><Trash2 className="h-4 w-4" aria-hidden /> Delete</Button>}
              </>
            }
          />
          <div className="space-y-5">
            <section className="card p-5">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div><dt className="text-xs font-semibold text-gray-mid">Email</dt><dd><a className="text-red hover:underline" href={`mailto:${doc.email}`}>{doc.email}</a></dd></div>
                <div><dt className="text-xs font-semibold text-gray-mid">Phone</dt><dd>{doc.phone || 'Not given'}</dd></div>
                <div><dt className="text-xs font-semibold text-gray-mid">Organisation</dt><dd>{doc.organisation || 'Not given'}</dd></div>
                <div><dt className="text-xs font-semibold text-gray-mid">Regarding</dt><dd>{doc.reference || doc.subject || 'Not given'}</dd></div>
              </dl>
              <h2 className="mb-1 mt-5 text-[13px] font-semibold">Message</h2>
              <p className="whitespace-pre-wrap rounded bg-surface p-3">{doc.message}</p>
            </section>

            <section className="card p-5" aria-labelledby="st-h">
              <h2 id="st-h" className="text-base font-bold">Status <span className="ml-2 align-middle"><Tag tone={doc.status === 'new' ? 'red' : 'neutral'}>{ENQUIRY_STATUS[doc.status]}</Tag></span></h2>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Change status">
                {Object.entries(ENQUIRY_STATUS).filter(([v]) => v !== doc.status).map(([v, l]) => (
                  <Button key={v} net size="sm" disabled={busy} onClick={() => update({ status: v }, `Marked as ${l.toLowerCase()}`)}>Mark as {l.toLowerCase()}</Button>
                ))}
              </div>
              <label htmlFor="notes" className="mb-1 mt-5 block text-[13px] font-semibold">Internal notes</label>
              <textarea id="notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} className={cx(inputCls, 'border-line')} placeholder="Notes for the team. Never shown to the sender." />
              <Button className="mt-2" variant="primary" disabled={busy || !notesDirty} onClick={() => update({ internalNotes: notes }, 'Notes saved')}>Save notes</Button>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
