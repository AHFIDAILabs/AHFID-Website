'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, ExternalLink, Trash2, Upload } from 'lucide-react';
import { api, qs, type ListMeta } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatBytes, formatDate, type MediaItem } from '@/lib/types';
import { MediaThumb, uploadMedia } from '@/components/MediaPicker';
import { inputCls } from '@/components/form/fields';
import { Button, EmptyState, ErrorNote, PageHeader, Pagination, Skeleton, cx, useConfirm, useToast } from '@/components/ui/ui';

const TABS = [
  { key: '', label: 'All' }, { key: 'image', label: 'Images' }, { key: 'video', label: 'Videos' }, { key: 'raw', label: 'Documents' },
];

export default function MediaPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [sel, setSel] = useState<MediaItem | null>(null);
  const [alt, setAlt] = useState('');
  const [savingAlt, setSavingAlt] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    setError('');
    try {
      const { data, meta: m } = await api.get<MediaItem[]>(`/media${qs({ page: p, limit: 24 })}`);
      setItems(data);
      setMeta(m || null);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(page); }, [page, load]);
  useEffect(() => { setAlt(sel?.alt || ''); }, [sel]);

  async function onFiles(files: FileList | File[] | null) {
    if (!files || !files.length) return;
    setUploading(true);
    let ok = 0;
    for (const f of Array.from(files)) {
      try { await uploadMedia(f); ok++; } catch (e) { toast('error', (e as Error).message); }
    }
    setUploading(false);
    if (input.current) input.current.value = '';
    if (ok) { toast('success', `Uploaded ${ok} ${ok === 1 ? 'file' : 'files'}`); setPage(1); await load(1); }
  }

  async function saveAlt() {
    if (!sel) return;
    setSavingAlt(true);
    try {
      const { data } = await api.put<MediaItem>(`/media/${sel._id}`, { alt });
      setItems((l) => l.map((x) => (x._id === data._id ? data : x)));
      setSel(data);
      toast('success', 'Alt text saved');
    } catch (e) { toast('error', (e as Error).message); } finally { setSavingAlt(false); }
  }

  async function remove() {
    if (!sel) return;
    const ok = await confirm({ title: 'Delete this file?', body: <p>“{sel.name}” will be deleted from the media library and from storage. Pages that still use it will show a broken file.</p>, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    try {
      await api.del(`/media/${sel._id}`);
      toast('success', 'Deleted');
      setSel(null);
      load(page);
    } catch (e) { toast('error', (e as Error).message); }
  }

  async function copy() {
    if (!sel) return;
    try { await navigator.clipboard.writeText(sel.url); toast('success', 'Link copied'); } catch { toast('error', 'Could not copy. Select the link and copy it manually.'); }
  }

  const shown = tab ? items.filter((m) => m.resourceType === tab) : items;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Media library" description="Images, videos and documents used across the site. Images and PDFs up to 15 MB, MP4 or WebM video up to 100 MB."
        actions={
          <>
            <input ref={input} id="media-upload" type="file" multiple accept="image/jpeg,image/png,image/webp,image/svg+xml,image/gif,application/pdf,video/mp4,video/webm" className="sr-only" onChange={(e) => onFiles(e.target.files)} />
            <Button variant="primary" disabled={uploading} onClick={() => input.current?.click()}><Upload className="h-4 w-4" aria-hidden /> {uploading ? 'Uploading…' : 'Upload files'}</Button>
          </>
        } />

      <div role="tablist" aria-label="Filter by type" className="mb-3 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button key={t.key} role="tab" type="button" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            className={cx('rounded px-3 py-1.5 font-semibold', tab === t.key ? 'bg-red text-white' : 'bg-white text-charcoal ring-1 ring-line hover:bg-surface')}>{t.label}</button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); onFiles(e.dataTransfer.files); }}
          className={cx('rounded-lg border-2 border-dashed bg-white p-3', dragOver ? 'border-red bg-red-tint' : 'border-line')}
        >
          {error && <ErrorNote message={error} />}
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="aspect-[4/3]" />)}</div>
          ) : shown.length === 0 ? (
            <EmptyState title="No files here">Drag files onto this area or use Upload files.</EmptyState>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {shown.map((m) => (
                <li key={m._id}>
                  <button type="button" onClick={() => setSel(m)} aria-pressed={sel?._id === m._id}
                    className={cx('block w-full overflow-hidden rounded border bg-white text-left', sel?._id === m._id ? 'border-red ring-2 ring-red' : 'border-line hover:border-red')}>
                    <MediaThumb m={m} className="aspect-[4/3] w-full" />
                    <span className="block truncate px-2 py-1.5 text-xs text-gray-mid">{m.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {meta && <div className="mt-4"><Pagination meta={meta} onPage={setPage} /></div>}
        </div>

        <aside aria-label="File details" className="h-fit card p-4 lg:sticky lg:top-20">
          {!sel ? <p className="text-gray-mid">Select a file to see its details.</p> : (
            <div className="space-y-3">
              {sel.resourceType === 'video'
                ? <video src={sel.url} controls preload="metadata" className="w-full rounded bg-charcoal" aria-label={sel.name} />
                : <MediaThumb m={sel} className="aspect-[4/3] w-full rounded" />}
              <dl className="space-y-1 text-[13px]">
                <div><dt className="inline font-semibold">Name: </dt><dd className="inline break-all">{sel.name}</dd></div>
                <div><dt className="inline font-semibold">Type: </dt><dd className="inline">{sel.mime || sel.resourceType}</dd></div>
                {sel.bytes ? <div><dt className="inline font-semibold">Size: </dt><dd className="inline">{formatBytes(sel.bytes)}</dd></div> : null}
                {sel.width ? <div><dt className="inline font-semibold">Dimensions: </dt><dd className="inline">{sel.width} × {sel.height}</dd></div> : null}
                <div><dt className="inline font-semibold">Uploaded: </dt><dd className="inline">{formatDate(sel.createdAt)}</dd></div>
              </dl>
              <div>
                <label htmlFor="media-url" className="mb-1 block text-[13px] font-semibold">Link</label>
                <input id="media-url" readOnly value={sel.url} onFocus={(e) => e.currentTarget.select()} className={cx(inputCls, 'border-line text-xs')} />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" onClick={copy}><Copy className="h-4 w-4" aria-hidden /> Copy link</Button>
                  <a href={sel.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-2.5 py-1.5 text-[13px] font-semibold hover:bg-surface">Open <ExternalLink className="h-4 w-4" aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
                </div>
              </div>
              {sel.resourceType === 'image' && (
                <div>
                  <label htmlFor="media-alt" className="mb-1 block text-[13px] font-semibold">Default alt text</label>
                  <input id="media-alt" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Describe the image" className={cx(inputCls, 'border-line')} />
                  <Button net size="sm" className="mt-2" disabled={savingAlt || alt === (sel.alt || '')} onClick={saveAlt}>{savingAlt ? 'Saving…' : 'Save alt text'}</Button>
                </div>
              )}
              {isAdmin && <Button variant="danger" size="sm" onClick={remove}><Trash2 className="h-4 w-4" aria-hidden /> Delete file</Button>}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
