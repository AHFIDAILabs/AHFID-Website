'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ExternalLink, Save, Trash2 } from 'lucide-react';
import { api, ApiError, SITE_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { deepEqual, flattenFields, toFormValues, toPayload, validate } from '@/lib/forms';
import { allFields, RESOURCES } from '@/lib/resources';
import type { Doc } from '@/lib/types';
import { FormEngine, ErrorSummary } from './form/FormEngine';
import { PlaceholderBanner, StatusPanel } from './StatusPanel';
import { PageEditor } from './PageEditor';
import { Button, ErrorNote, PageHeader, Skeleton, StatusBadge, useConfirm, useDirtyFlag, useToast } from './ui/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

export function ResourceEditor({ resource, id }: { resource: string; id?: string }) {
  const cfg = RESOURCES[resource];
  if (resource === 'pages') return <PageEditor id={id} />;
  return <GenericEditor key={`${resource}-${id || 'new'}`} cfg={cfg} id={id} />;
}

function GenericEditor({ cfg, id }: { cfg: (typeof RESOURCES)[string]; id?: string }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const { isAdmin } = useAuth();
  const { setDirty } = useDirtyFlag();
  const fields = useMemo(() => allFields(cfg), [cfg]);
  const isNew = !id;

  const [doc, setDoc] = useState<Doc | null>(null);
  const [values, setValues] = useState<Record<string, any>>(() => toFormValues(null, fields));
  const [initial, setInitial] = useState<Record<string, any>>(() => toFormValues(null, fields));
  const [newStatus, setNewStatus] = useState<'draft' | 'review' | 'published'>('draft');
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const apply = useCallback((d: Doc) => {
    const v = toFormValues(d, fields);
    setDoc(d);
    setValues(v);
    setInitial(v);
  }, [fields]);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    setLoading(true);
    api.get<Doc>(`/${cfg.key}/${id}`)
      .then((r) => { if (!cancelled) apply(r.data); })
      .catch((e) => { if (!cancelled) setLoadError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [cfg.key, id, isNew, apply]);

  const dirty = !deepEqual(values, initial);
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  const fieldLabels = useMemo(() => {
    const m: Record<string, string> = {};
    for (const f of flattenFields(fields)) m[f.name] = f.label;
    return m;
  }, [fields]);
  // Errors whose path matches no rendered field (e.g. an API-level message) are listed in the summary.
  const knownPaths = useMemo(() => new Set(fields.map((f) => f.name)), [fields]);
  const summaryErrors = Object.fromEntries(Object.entries(errors).filter(([k]) => !knownPaths.has(k.split('.')[0])));

  async function save() {
    const clientErrors = validate(values, fields);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      toast('error', 'Some fields need attention');
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      // On update, emptied optional fields are sent as null so they are really cleared.
      const payload = toPayload(values, fields, !isNew);
      if (isNew) {
        const status = isAdmin ? newStatus : newStatus === 'published' ? 'review' : newStatus;
        const { data } = await api.post<Doc>(`/${cfg.key}`, cfg.publishable ? { ...payload, status } : payload);
        toast('success', `Created ${cfg.singular}`);
        setDirty(false);
        router.replace(`/${cfg.key}/edit?id=${data._id}`);
      } else {
        await api.put<Doc>(`/${cfg.key}/${id}`, payload);
        // Re-read so populated references display correctly.
        const fresh = await api.get<Doc>(`/${cfg.key}/${id}`);
        apply(fresh.data);
        toast('success', 'Saved');
      }
    } catch (e) {
      if (e instanceof ApiError && e.issues.length) {
        setErrors(Object.fromEntries(e.issues.map((i) => [i.path, i.message])));
        toast('error', 'The server rejected some fields');
      } else {
        toast('error', (e as Error).message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!doc) return;
    const ok = await confirm({
      title: `Delete this ${cfg.singular}?`,
      body: <p>“{String(doc[cfg.labelField] || '')}” will be permanently deleted. This cannot be undone.</p>,
      confirmLabel: 'Delete', danger: true,
    });
    if (!ok) return;
    try {
      await api.del(`/${cfg.key}/${doc._id}`);
      toast('success', `Deleted ${cfg.singular}`);
      setDirty(false);
      router.replace(`/${cfg.key}`);
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }

  async function confirmPlaceholder() {
    if (!doc) return;
    try {
      const { data } = await api.put<Doc>(`/${cfg.key}/${doc._id}`, { isPlaceholder: false });
      setDoc((d) => ({ ...(d as Doc), isPlaceholder: data.isPlaceholder }));
      setValues((v) => ({ ...v, isPlaceholder: false }));
      setInitial((v) => ({ ...v, isPlaceholder: false }));
      toast('success', 'Marked as confirmed');
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }

  const siteHref = doc && cfg.siteRoute ? cfg.siteRoute(doc) : null;
  const heading = isNew ? `New ${cfg.singular}` : String(doc?.[cfg.labelField] || (loading ? 'Loading…' : cfg.singular));

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/${cfg.key}`} className="mb-3 inline-flex items-center gap-1 text-gray-mid hover:text-red">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {cfg.label}
      </Link>
      <PageHeader
        title={heading}
        description={!isNew && doc ? <span className="inline-flex items-center gap-2">{cfg.publishable && <StatusBadge status={doc.status} />}</span> : undefined}
        actions={
          <>
            {siteHref && (
              <a href={`${SITE_URL}${siteHref}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-3 py-2 text-sm font-semibold hover:bg-surface">
                View on site <ExternalLink className="h-4 w-4" aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            {!isNew && isAdmin && !loading && doc && <Button variant="danger" onClick={remove}><Trash2 className="h-4 w-4" aria-hidden /> Delete</Button>}
            {(isNew || (!loading && doc)) && (
              <Button variant="primary" onClick={save} disabled={saving || (!isNew && !dirty)}>
                <Save className="h-4 w-4" aria-hidden /> {saving ? 'Saving…' : isNew ? `Create ${cfg.singular}` : 'Save changes'}
              </Button>
            )}
          </>
        }
      />

      {loadError ? <ErrorNote message={loadError} /> : loading ? (
        <div className="space-y-4"><Skeleton className="h-24" /><Skeleton className="h-64" /></div>
      ) : (
        <div className="space-y-5">
          {doc?.isPlaceholder && <PlaceholderBanner onConfirm={confirmPlaceholder} />}
          {cfg.publishable && !isNew && doc && (
            <StatusPanel endpoint={cfg.key} doc={doc} disabled={dirty} onChanged={(d) => setDoc((x) => ({ ...(x as Doc), status: d.status, publishedAt: d.publishedAt }))} />
          )}
          {cfg.publishable && isNew && (
            <div className="card p-4">
              <label htmlFor="new-status" className="mb-1 block text-[13px] font-semibold">Starting status</label>
              <select id="new-status" value={newStatus} onChange={(e) => setNewStatus(e.target.value as typeof newStatus)} className="rounded border border-line bg-white px-3 py-2 text-sm">
                <option value="draft">Draft</option>
                <option value="review">In review</option>
                {isAdmin && <option value="published">Published</option>}
              </select>
              {!isAdmin && <p className="mt-1 text-xs text-gray-mid">Only administrators can publish.</p>}
            </div>
          )}
          <ErrorSummary errors={summaryErrors} labels={fieldLabels} />
          <FormEngine sections={cfg.sections} values={values} onChange={setValues} errors={errors} />
          <Preview cfg={cfg} values={values} />
          {siteHref && (
            <p className="text-xs text-gray-mid">The public site is rebuilt after changes, so the live page can take a few minutes to update.</p>
          )}
        </div>
      )}
    </div>
  );
}

function Preview({ cfg, values }: { cfg: (typeof RESOURCES)[string]; values: Record<string, any> }) {
  const [open, setOpen] = useState(false);
  const title = values[cfg.labelField] || '(untitled)';
  const lead = values.summary || values.bio || values.quote || values.description || values.intro || '';
  const image = values.heroImage || values.coverImage || values.portrait || values.logo;
  return (
    <section className="card p-4 sm:p-5" aria-label="Preview">
      <button type="button" className="flex w-full items-center justify-between text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="text-base font-bold">Preview of the main fields</span>
        <span className="text-gray-mid">{open ? 'Hide' : 'Show'}</span>
      </button>
      {open && (
        <div className="mt-4 max-w-md overflow-hidden rounded border border-line">
          {image?.url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image.url} alt={image.alt || ''} className="aspect-[4/3] w-full object-cover" />
          )}
          <div className="p-4">
            <p className="text-lg font-bold leading-snug">{title}</p>
            {lead && <p className="mt-2 line-clamp-4 text-gray-mid">{lead}</p>}
            <p className="mt-3 text-xs text-gray-mid">Simplified preview. Layout on the live site will differ.</p>
          </div>
        </div>
      )}
    </section>
  );
}
