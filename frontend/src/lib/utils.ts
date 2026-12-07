import type { Metadata } from 'next';
import { SITE_URL } from './api';
import type { Seo } from './types';

/** Values like "[Vision statement — to be confirmed]" are placeholders and must never render as real copy. */
export const isPlaceholder = (s?: string | null): boolean => !s || /^\s*\[.*\]\s*$/s.test(s) || /\[[^\]]*(to be confirmed|to be provided)[^\]]*\]/i.test(s);
export const clean = (s?: string | null): string | undefined => (isPlaceholder(s) ? undefined : (s as string));
export const cleanList = (a?: (string | undefined)[] | null): string[] => (a ?? []).filter((x): x is string => !!x && !isPlaceholder(x));

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export function formatDate(iso?: string, opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', opts);
}

export function plain(s?: string, max = 160): string {
  const t = (s ?? '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

export function pageMeta(opts: { title: string; description?: string; path: string; seo?: Seo; image?: string }): Metadata {
  const title = opts.seo?.title || opts.title;
  const description = opts.seo?.description || (opts.description ? plain(opts.description) : undefined);
  const url = `${SITE_URL}${opts.path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title, description, url, siteName: 'Africa Hub for Innovation & Development', type: 'website', locale: 'en_GB',
      images: opts.image ? [{ url: opts.image }] : undefined,
    },
    twitter: { card: opts.image ? 'summary_large_image' : 'summary', title, description },
  };
}

export const TIER_LABELS: Record<string, string> = {
  board: 'Board & governance',
  executive: 'Executive leadership',
  technical: 'Technical experts',
  research: 'Research & innovation team',
  associate: 'Associates & consultants',
  advisory: 'Advisory network',
};
export const TIER_SLUGS: Record<string, string> = {
  board: 'board-governance',
  executive: 'executive-leadership',
  technical: 'technical-experts',
  research: 'research-innovation',
  associate: 'associates-consultants',
  advisory: 'advisory-network',
};
export const TIER_BY_SLUG = Object.fromEntries(Object.entries(TIER_SLUGS).map(([k, v]) => [v, k])) as Record<string, string>;

export const PUB_TYPE_LABELS: Record<string, string> = {
  'research-publication': 'Research publication',
  'technical-report': 'Technical report',
  'policy-brief': 'Policy brief',
  article: 'Article',
  news: 'News',
  event: 'Event',
  webinar: 'Webinar',
  resource: 'Resource',
  unclassified: 'Publication',
};

/** Knowledge Hub sections: slug -> publication types it lists. */
export const HUB_SECTIONS: { slug: string; label: string; types: string[]; blurb: string }[] = [
  { slug: 'research-publications', label: 'Research publications', types: ['research-publication'], blurb: 'Peer-reviewed and independent research from AHFID and AI4SID.' },
  { slug: 'technical-reports', label: 'Technical reports', types: ['technical-report', 'unclassified'], blurb: 'Assessment, social listening and workshop reports.' },
  { slug: 'policy-briefs', label: 'Policy briefs', types: ['policy-brief'], blurb: 'Short briefs written for decision makers.' },
  { slug: 'articles-insights', label: 'Articles & insights', types: ['article', 'resource'], blurb: 'Guides, articles and practical resources.' },
  { slug: 'news-updates', label: 'News & updates', types: ['news'], blurb: 'News from AHFID.' },
  { slug: 'events-webinars', label: 'Events & webinars', types: ['event', 'webinar'], blurb: 'Upcoming and past events and webinars.' },
];
export const HUB_RESERVED = [...HUB_SECTIONS.map((s) => s.slug), 'programmes'];

/** A statically exported dynamic route needs at least one param. A collection that is genuinely empty gets a placeholder that renders the 404 page. */
export const orNone = (items: { slug: string }[]): { slug: string }[] => (items.length ? items : [{ slug: '_none' }]);
