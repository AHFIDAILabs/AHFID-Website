'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Film, Upload } from 'lucide-react';
import { api, ApiError, qs, type ListMeta } from '@/lib/api';
import { formatBytes, type MediaItem } from '@/lib/types';
import { Button, ErrorNote, Modal, Pagination, Skeleton, cx, useToast } from './ui/ui';

export type MediaAccept = 'image' | 'file' | 'video' | 'any';

const ACCEPT_ATTR: Record<MediaAccept, string> = {
  image: 'image/jpeg,image/png,image/webp,image/svg+xml,image/gif',
  file: 'application/pdf,image/jpeg,image/png,image/webp',
  video: 'video/mp4,video/webm',
  any: 'image/jpeg,image/png,image/webp,image/svg+xml,image/gif,application/pdf,video/mp4,video/webm',
};
const MAX_BYTES = { image: 15, video: 100 };

export function matchesAccept(m: MediaItem, accept: MediaAccept): boolean {
  if (accept === 'any') return true;
  if (accept === 'image') return m.resourceType === 'image';
  if (accept === 'video') return m.resourceType === 'video';
  return m.resourceType === 'image' || m.resourceType === 'raw';
}

export async function uploadMedia(file: File): Promise<MediaItem> {
  const limit = file.type.startsWith('video/') ? MAX_BYTES.video : MAX_BYTES.image;
  if (file.size > limit * 1024 * 1024) {
    throw new ApiError(400, `${file.name} is larger than ${limit} MB`);
  }
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.upload<MediaItem>('/media', form);
  return data;
}

export function MediaThumb({ m, className }: { m: MediaItem; className?: string }) {
  if (m.resourceType === 'image') {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={m.url} alt={m.alt || ''} loading="lazy" className={cx('object-cover', className)} />;
  }
  return (
    <div className={cx('flex flex-col items-center justify-center gap-1 bg-line text-gray-mid', className)}>
      {m.resourceType === 'video' ? <Film className="h-8 w-8" aria-hidden /> : <FileText className="h-8 w-8" aria-hidden />}
      <span className="max-w-full truncate px-2 text-xs">{m.name}</span>
    </div>
  );
}

export function MediaPicker({
  open, onClose, onSelect, onSelectMany, multiple = false, accept = 'image', title,
}: {
  open: boolean; onClose: () => void; onSelect?: (m: MediaItem) => void;
  /** With `multiple`, items are toggled and confirmed together with "Add selected". */
  multiple?: boolean; onSelectMany?: (items: MediaItem[]) => void;
  accept?: MediaAccept; title?: string;
}) {
  const toast = useToast();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [picked, setPicked] = useState<MediaItem[]>([]);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    setError('');
    try {
      const { data, meta: m } = await api.get<MediaItem[]>(`/media${qs({ page: p, limit: 24 })}`);
      setItems(data);
      setMeta(m || null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (open) load(page); }, [open, page, load]);
  useEffect(() => { if (open) setPicked([]); }, [open]);

  const isPicked = (m: MediaItem) => picked.some((x) => x._id === m._id);
  const toggle = (m: MediaItem) => setPicked((l) => (isPicked(m) ? l.filter((x) => x._id !== m._id) : [...l, m]));

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    let last: MediaItem | null = null;
    const added: MediaItem[] = [];
    for (const f of Array.from(files)) {
      try {
        last = await uploadMedia(f);
        added.push(last);
        toast('success', `Uploaded ${f.name}`);
      } catch (e) {
        toast('error', (e as Error).message);
      }
    }
    setUploading(false);
    if (input.current) input.current.value = '';
    // In multi-select mode, freshly uploaded files are selected for the person.
    if (multiple && added.length) setPicked((l) => [...l, ...added.filter((a) => accept === 'any' || matchesAccept(a, accept))]);
    if (last) { setPage(1); await load(1); }
  }

  const shown = items.filter((m) => matchesAccept(m, accept));
  const noun = accept === 'video' ? 'videos' : accept === 'file' ? 'images or PDFs' : accept === 'any' ? 'files' : 'images';

  return (
    <Modal open={open} onClose={onClose} wide title={title || (multiple ? 'Choose images from the media library' : 'Choose from the media library')}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {multiple && (
            <Button variant="primary" net={false} disabled={picked.length === 0} onClick={() => { onSelectMany?.(picked); }}>
              Add selected{picked.length ? ` (${picked.length})` : ''}
            </Button>
          )}
        </>
      }>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-gray-mid">Showing {noun}. {multiple ? 'Select as many as you need, then choose Add selected.' : 'Select one to use it.'}</p>
        <div>
          <input ref={input} type="file" multiple accept={ACCEPT_ATTR[accept]} className="sr-only" id="media-picker-upload" onChange={(e) => onFiles(e.target.files)} />
          <Button variant="primary" disabled={uploading} onClick={() => input.current?.click()}>
            <Upload className="h-4 w-4" aria-hidden /> {uploading ? 'Uploading…' : 'Upload new'}
          </Button>
        </div>
      </div>
      {error && <ErrorNote message={error} />}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="aspect-[4/3]" />)}</div>
      ) : shown.length === 0 ? (
        <p className="py-8 text-center text-gray-mid">Nothing here yet. Upload a file to get started.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {shown.map((m) => (
            <li key={m._id}>
              <button type="button" aria-pressed={multiple ? isPicked(m) : undefined}
                onClick={() => (multiple ? toggle(m) : onSelect?.(m))}
                className={cx('group relative block w-full overflow-hidden rounded border bg-white text-left hover:border-red', multiple && isPicked(m) ? 'border-red ring-2 ring-red' : 'border-line')}>
                <MediaThumb m={m} className="aspect-[4/3] w-full" />
                {multiple && isPicked(m) && (
                  <span className="absolute right-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-red px-1 text-xs font-bold text-white">
                    <span className="sr-only">Selected, number </span>{picked.findIndex((x) => x._id === m._id) + 1}
                  </span>
                )}
                <span className="block truncate px-2 py-1.5 text-xs text-gray-mid">{m.name} {m.bytes ? `· ${formatBytes(m.bytes)}` : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {meta && <div className="mt-4"><Pagination meta={meta} onPage={setPage} /></div>}
    </Modal>
  );
}
