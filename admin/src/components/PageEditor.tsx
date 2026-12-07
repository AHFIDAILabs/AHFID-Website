'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ExternalLink, Save, Trash2 } from 'lucide-react';
import { api, ApiError, SITE_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { deepEqual, flattenFields, toFormValues, toPayload, validate, type Field, type Section } from '@/lib/forms';
import { RESOURCES } from '@/lib/resources';
import type { Doc } from '@/lib/types';
import { FormEngine, ErrorSummary } from './form/FormEngine';
import { FieldRenderer } from './form/fields';
import { HeroEditor, validateHero, DEFAULT_INTERVAL, type HeroValue } from './HeroEditor';
import { EMPTY_GALLERY, GalleryEditor, toGalleryValue, validateGallery, type GalleryValue } from './GalleryEditor';
import { PlaceholderBanner, StatusPanel } from './StatusPanel';
import { Button, ErrorNote, PageHeader, Skeleton, StatusBadge, useConfirm, useDirtyFlag, useToast } from './ui/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

const heroText: Field = {
  kind: 'object', name: 'heroText', label: 'Headline and button',
  sub: [
    { kind: 'text', name: 'headline', label: 'Headline', required: true },
    { kind: 'text', name: 'highlight', label: 'Word to highlight in red', hint: 'Must appear in the headline.' },
    { kind: 'text', name: 'subline', label: 'Line under the headline' },
    { kind: 'text', name: 'ctaLabel', label: 'Button label' },
    { kind: 'text', name: 'ctaHref', label: 'Button link', hint: 'A path such as /our-work or a full https:// link.' },
  ],
};
const legalBody: Field = { kind: 'textlist', name: 'body', label: 'Paragraphs', rows: 4, addLabel: 'Add a paragraph', hint: 'Each box is one paragraph.' };

/** `gallery.after` is the title of the section the photo gallery editor is shown after. */
interface Known {
  hero?: boolean;
  gallery?: { after: string };
  /** The page content itself is {eyebrow, heading, intro, items[]}, edited with the photo-list editor. */
  photoList?: boolean;
  sections: Section[];
}
const KNOWN: Record<string, Known> = {
  home: {
    hero: true,
    gallery: { after: 'Feature block' },
    sections: [
      { title: 'Hero text', fields: [heroText] },
      { title: 'Feature block', description: 'A highlighted block with an optional picture, for example the AI in Health Summit.', fields: [{ kind: 'object', name: 'feature', label: 'Feature', sub: [
        { kind: 'text', name: 'eyebrow', label: 'Small heading' },
        { kind: 'text', name: 'heading', label: 'Heading' },
        { kind: 'text', name: 'meta', label: 'Date or place line', hint: 'For example 19 and 20 October 2026, Abuja.' },
        { kind: 'textarea', name: 'body', label: 'Text', rows: 4 },
        { kind: 'image', name: 'image', label: 'Picture (optional)', hint: 'Remove the picture to show the block without one.' },
        { kind: 'text', name: 'ctaLabel', label: 'Button label' },
        { kind: 'text', name: 'ctaHref', label: 'Button link', hint: 'A path such as /our-work or a full https:// link.' },
      ] }] },
      { title: 'Who we are section', fields: [{ kind: 'object', name: 'about', label: 'About block', sub: [
        { kind: 'text', name: 'eyebrow', label: 'Small heading' },
        { kind: 'text', name: 'heading', label: 'Heading' },
        { kind: 'textarea', name: 'body', label: 'Text', rows: 3 },
        { kind: 'text', name: 'linkLabel', label: 'Link label' },
        { kind: 'text', name: 'linkHref', label: 'Link target' },
      ] }] },
      { title: 'What partners get', description: 'The four outcomes shown under "How we work".', fields: [{ kind: 'object', name: 'outcomes', label: 'Section', sub: [
        { kind: 'text', name: 'eyebrow', label: 'Small heading' },
        { kind: 'textarea', name: 'intro', label: 'Introduction', rows: 3 },
        { kind: 'group', name: 'items', label: 'Outcomes', itemName: 'Outcome', addLabel: 'Add an outcome', sub: [
          { kind: 'text', name: 'title', label: 'Title', required: true },
          { kind: 'textarea', name: 'body', label: 'Text', rows: 2 },
        ] },
      ] }] },
      { title: 'Who we are photo ring', description: 'The ring of summit photographs beside the "Who we are" text. At least three photos are needed for it to show.', fields: [{ kind: 'object', name: 'portrait', label: 'Ring', sub: [
        { kind: 'images', name: 'photos', label: 'Photographs', max: 6, captioned: true, hint: 'Real photographs only. The first six are used, in this order.' },
      ] }] },
      { title: 'Core values background', fields: [{ kind: 'object', name: 'values', label: 'Core values', sub: [
        { kind: 'image', name: 'background', label: 'Background photograph', hint: 'Shown in greyscale and slightly blurred behind the values. Remove it for a plain dark background.' },
      ] }] },
      { title: 'Featured projects section', description: 'The projects shown on the home page: one large card and three smaller ones.', fields: [{ kind: 'object', name: 'featured', label: 'Featured projects', sub: [
        { kind: 'text', name: 'eyebrow', label: 'Small heading' },
        { kind: 'text', name: 'heading', label: 'Heading' },
        { kind: 'text', name: 'buttonLabel', label: 'Button label', hint: 'The button that links to all projects. Leave empty for "View all projects".' },
        { kind: 'refs', name: 'projects', label: 'Projects to show', resource: 'projects', manage: true, max: 4, hint: 'Up to 4 projects: the first is the large card. Draft projects can be added and published here. Leave empty to use projects ticked "Featured on the home page" and "Show as a case study". The public site updates after its next rebuild.' },
      ] }] },
      { title: 'Call to action banner', fields: [{ kind: 'object', name: 'cta', label: 'Banner', sub: [
        { kind: 'textarea', name: 'text', label: 'Statement', rows: 2 },
        { kind: 'text', name: 'label', label: 'Button label' },
        { kind: 'text', name: 'href', label: 'Button link' },
        { kind: 'images', name: 'images', label: 'Background photos', max: 8, altOptional: true, hint: 'Real photographs only. They change slowly behind the banner and show most strongly on the right, fading out towards the text. Leave empty for a plain banner.' },
      ] }] },
    ],
  },
  about: {
    sections: [{ title: 'Content', fields: [
      { kind: 'textarea', name: 'lead', label: 'Lead statement', rows: 2 },
      { kind: 'textlist', name: 'body', label: 'Paragraphs', rows: 5, addLabel: 'Add a paragraph' },
      { kind: 'tags', name: 'sectors', label: 'Sectors' },
    ] }],
  },
  'our-approach': {
    sections: [{ title: 'Content', fields: [
      { kind: 'group', name: 'steps', label: 'Steps', itemName: 'Step', addLabel: 'Add a step', sub: [
        { kind: 'text', name: 'title', label: 'Title', required: true },
        { kind: 'textarea', name: 'body', label: 'Text', rows: 2 },
      ] },
      { kind: 'tags', name: 'principles', label: 'Principles' },
    ] }],
  },
  gallery: { photoList: true, sections: [] },
  'privacy-policy': { sections: [{ title: 'Content', fields: [legalBody] }] },
  'terms-of-use': { sections: [{ title: 'Content', fields: [legalBody] }] },
  'accessibility-statement': { sections: [{ title: 'Content', fields: [legalBody] }] },
};

const slugField: Field = { kind: 'text', name: 'slug', label: 'URL slug', required: true, hint: 'Lowercase letters, numbers and hyphens. The site looks pages up by this slug.' };
const seoField: Field = { kind: 'object', name: 'seo', label: 'Search engine details', sub: [
  { kind: 'text', name: 'title', label: 'Page title' },
  { kind: 'textarea', name: 'description', label: 'Description', rows: 2 },
] };

export function PageEditor({ id }: { id?: string }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const { isAdmin } = useAuth();
  const { setDirty } = useDirtyFlag();
  const cfg = RESOURCES.pages;
  const isNew = !id;

  const [doc, setDoc] = useState<Doc | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [top, setTop] = useState<Record<string, any>>({ title: '', slug: '', isPlaceholder: false, seo: { title: '', description: '' } });
  const [content, setContent] = useState<Record<string, any>>({});
  const [hero, setHero] = useState<HeroValue>({ slides: [], intervalMs: DEFAULT_INTERVAL });
  const [gallery, setGallery] = useState<GalleryValue>(EMPTY_GALLERY);
  const [extra, setExtra] = useState('');
  const [snapshot, setSnapshot] = useState('');

  const known = KNOWN[doc?.slug || ''];
  const contentFields = useMemo(() => (known ? known.sections.flatMap((s) => s.fields) : []), [known]);
  const topFields = useMemo<Field[]>(() => [
    { kind: 'text', name: 'title', label: 'Page title', required: true },
    ...(isNew ? [slugField] : []),
    { kind: 'boolean', name: 'isPlaceholder', label: 'Not yet confirmed by AHFID', hint: 'Tick this for text that still needs checking.' },
    seoField,
  ], [isNew]);

  const apply = useCallback((d: Doc) => {
    const k = KNOWN[d.slug];
    const cf = k ? k.sections.flatMap((s) => s.fields) : [];
    const c = d.content || {};
    const kk = new Set([...cf.map((f) => f.name), ...(k?.hero ? ['hero'] : []), ...(k?.gallery ? ['gallery'] : []), ...(k?.photoList ? ['eyebrow', 'heading', 'intro', 'items'] : [])]);
    const rest = Object.fromEntries(Object.entries(c).filter(([key]) => !kk.has(key)));
    const nextTop = { title: d.title || '', slug: d.slug || '', isPlaceholder: !!d.isPlaceholder, seo: { title: d.seo?.title || '', description: d.seo?.description || '' } };
    const nextContent = toFormValues(c, cf);
    const nextHero: HeroValue = {
      slides: Array.isArray(c.hero?.slides) ? c.hero.slides.map((s: any) => ({ type: s.type === 'video' ? 'video' : 'image', src: s.src || '', poster: s.poster || '', alt: s.alt || '', position: s.position || '50% 50%' })) : [],
      intervalMs: Number(c.hero?.intervalMs) || DEFAULT_INTERVAL,
    };
    const nextExtra = Object.keys(rest).length ? JSON.stringify(rest, null, 2) : '';
    const nextGallery = toGalleryValue(k?.photoList ? c : c.gallery);
    setDoc(d); setTop(nextTop); setContent(nextContent); setHero(nextHero); setGallery(nextGallery); setExtra(nextExtra);
    setSnapshot(JSON.stringify({ nextTop, nextContent, nextHero, nextGallery, nextExtra }));
  }, []);

  useEffect(() => {
    if (isNew) { setSnapshot(JSON.stringify({ nextTop: top, nextContent: {}, nextHero: hero, nextGallery: EMPTY_GALLERY, nextExtra: '' })); return; }
    let cancelled = false;
    api.get<Doc>(`/pages/${id}`)
      .then((r) => { if (!cancelled) apply(r.data); })
      .catch((e) => { if (!cancelled) setLoadError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew, apply]);

  const current = JSON.stringify({ nextTop: top, nextContent: content, nextHero: hero, nextGallery: gallery, nextExtra: extra });
  const dirty = snapshot !== '' && !deepEqual(JSON.parse(current), JSON.parse(snapshot));
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  const showExtra = extra !== '' || !known;
  const labels = useMemo(() => Object.fromEntries(flattenFields([...topFields, ...contentFields]).map((f) => [f.name, f.label])), [topFields, contentFields]);

  async function save() {
    const errs: Record<string, string> = {
      ...validate(top, topFields),
      ...validate(content, contentFields),
      ...(known?.hero ? validateHero(hero) : {}),
      ...(known?.gallery || known?.photoList ? validateGallery(gallery) : {}),
    };
    let extraObj: Record<string, unknown> = {};
    if (extra.trim()) {
      try {
        const parsed = JSON.parse(extra);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
        extraObj = parsed;
      } catch {
        errs.extra = 'This must be a valid JSON object, for example {"key": "value"}';
      }
    }
    if (isNew && top.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(top.slug)) errs.slug = 'Use lowercase letters, numbers and single hyphens';
    if (Object.keys(errs).length) {
      setErrors(errs);
      toast('error', 'Some fields need attention');
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      const base = doc?.content || {};
      const known2 = toPayload(content, contentFields);
      const merged: Record<string, any> = { ...base, ...extraObj };
      for (const [k, v] of Object.entries(known2)) {
        merged[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' ? { ...base[k], ...v } : v;
      }
      if (known?.hero) {
        merged.hero = {
          ...(base.hero || {}),
          slides: hero.slides.map((s) => ({
            type: s.type, src: s.src.trim(), alt: s.alt.trim(), position: s.position || '50% 50%',
            ...(s.type === 'video' && s.poster?.trim() ? { poster: s.poster.trim() } : {}),
          })),
          intervalMs: hero.intervalMs,
        };
      }
      if (known?.gallery) {
        merged.gallery = {
          ...(base.gallery || {}),
          eyebrow: gallery.eyebrow.trim(),
          heading: gallery.heading.trim(),
          items: gallery.items.map(({ src, alt, caption, ...rest }) => ({ ...rest, src: src.trim(), alt: alt.trim(), caption: caption.trim() })),
        };
      }
      if (known?.photoList) {
        merged.eyebrow = gallery.eyebrow.trim();
        merged.heading = gallery.heading.trim();
        merged.intro = gallery.intro.trim();
        merged.items = gallery.items.map(({ src, alt, caption, ...rest }) => ({ ...rest, src: src.trim(), alt: alt.trim(), caption: caption.trim() }));
      }
      const payload: Record<string, any> = { title: top.title, isPlaceholder: !!top.isPlaceholder, seo: toPayload({ seo: top.seo }, [seoField]).seo, content: merged };
      if (isNew) payload.slug = top.slug;
      if (isNew) {
        const { data } = await api.post<Doc>('/pages', { ...payload, status: 'draft' });
        toast('success', 'Created page');
        setDirty(false);
        router.replace(`/pages/edit?id=${data._id}`);
      } else {
        await api.put<Doc>(`/pages/${id}`, payload);
        const fresh = await api.get<Doc>(`/pages/${id}`);
        apply(fresh.data);
        toast('success', 'Saved');
      }
    } catch (e) {
      if (e instanceof ApiError && e.issues.length) {
        setErrors(Object.fromEntries(e.issues.map((i) => [i.path, i.message])));
        toast('error', 'The server rejected some fields');
      } else toast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!doc) return;
    const ok = await confirm({ title: 'Delete this page?', body: <p>“{doc.title}” will be permanently deleted. The site may stop working for this page until it is recreated.</p>, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    try {
      await api.del(`/pages/${doc._id}`);
      toast('success', 'Deleted page');
      setDirty(false);
      router.replace('/pages');
    } catch (e) { toast('error', (e as Error).message); }
  }

  async function confirmPlaceholder() {
    if (!doc) return;
    try {
      await api.put(`/pages/${doc._id}`, { isPlaceholder: false });
      setDoc({ ...doc, isPlaceholder: false });
      setTop((t) => ({ ...t, isPlaceholder: false }));
      setSnapshot((s) => { const o = JSON.parse(s); o.nextTop.isPlaceholder = false; return JSON.stringify(o); });
      toast('success', 'Marked as confirmed');
    } catch (e) { toast('error', (e as Error).message); }
  }

  const siteHref = doc && cfg.siteRoute ? cfg.siteRoute(doc) : null;
  const topSections: Section[] = [{ title: 'Page', fields: topFields }];
  const summary = Object.fromEntries(Object.entries(errors).filter(([k]) => k === 'extra' ? false : !labels[k.split('.')[0]] && !k.startsWith('hero') && !k.startsWith('gallery')));

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/pages" className="mb-3 inline-flex items-center gap-1 text-gray-mid hover:text-red"><ArrowLeft className="h-4 w-4" aria-hidden /> Pages</Link>
      <PageHeader
        title={isNew ? 'New page' : doc?.title || (loading ? 'Loading…' : 'Page')}
        description={!isNew && doc ? <span className="inline-flex items-center gap-2"><StatusBadge status={doc.status} /><span>/{doc.slug}</span></span> : undefined}
        actions={
          <>
            {siteHref && (
              <a href={`${SITE_URL}${siteHref}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-3 py-2 text-sm font-semibold hover:bg-surface">
                View on site <ExternalLink className="h-4 w-4" aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            {!isNew && isAdmin && !loading && doc && <Button variant="danger" onClick={remove}><Trash2 className="h-4 w-4" aria-hidden /> Delete</Button>}
            {(isNew || (!loading && doc)) && <Button variant="primary" onClick={save} disabled={saving || (!isNew && !dirty)}><Save className="h-4 w-4" aria-hidden /> {saving ? 'Saving…' : isNew ? 'Create page' : 'Save changes'}</Button>}
          </>
        }
      />
      {loadError ? <ErrorNote message={loadError} /> : loading ? <div className="space-y-4"><Skeleton className="h-24" /><Skeleton className="h-64" /></div> : (
        <div className="space-y-5">
          {doc?.isPlaceholder && <PlaceholderBanner onConfirm={confirmPlaceholder} />}
          {!isNew && doc && <StatusPanel endpoint="pages" doc={doc} disabled={dirty} onChanged={(d) => setDoc((x) => ({ ...(x as Doc), status: d.status, publishedAt: d.publishedAt }))} />}
          <ErrorSummary errors={summary} labels={labels} />
          <FormEngine sections={topSections} values={top} onChange={setTop} errors={errors} />
          {known?.hero && <HeroEditor value={hero} onChange={setHero} errors={errors} />}
          {known && (() => {
            // The photo gallery editor sits right after the section named in `known.gallery.after`.
            const at = known.gallery ? known.sections.findIndex((s) => s.title === known.gallery!.after) + 1 : 0;
            const first = known.gallery ? known.sections.slice(0, at) : known.sections;
            const rest = known.gallery ? known.sections.slice(at) : [];
            return (
              <>
                {first.length > 0 && <FormEngine sections={first} values={content} onChange={setContent} errors={errors} />}
                {known.gallery && <GalleryEditor value={gallery} onChange={setGallery} errors={errors} />}
                {known.photoList && <GalleryEditor withIntro title="Gallery page" description="The introduction and pictures shown on the Gallery page, in this order. Use real AHFID photography." value={gallery} onChange={setGallery} errors={errors} />}
                {rest.length > 0 && <FormEngine sections={rest} values={content} onChange={setContent} errors={errors} />}
              </>
            );
          })()}
          {showExtra && (
            <section className="card p-4 sm:p-5">
              <h2 className="text-base font-bold">{known ? 'Other content (advanced)' : 'Page content (advanced)'}</h2>
              <p className="mb-3 mt-0.5 text-gray-mid">{known ? 'Content on this page that has no form yet. Edit it as JSON.' : 'This page has no dedicated form, so its content is edited as JSON. The site template decides which keys it reads.'}</p>
              <FieldRenderer field={{ kind: 'json', name: 'extra', label: 'Content as JSON' }} value={extra} onChange={setExtra} path="extra" errors={errors} />
            </section>
          )}
          {siteHref && <p className="text-xs text-gray-mid">The public site is rebuilt after changes, so the live page can take a few minutes to update.</p>}
        </div>
      )}
    </div>
  );
}
