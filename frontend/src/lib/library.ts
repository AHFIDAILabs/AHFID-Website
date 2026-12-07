import type { FileRef, Publication } from './types';

/** Group order and short codes for the library's type blocks. */
export const TYPE_ORDER = ['research-publication', 'technical-report', 'policy-brief', 'article', 'news', 'resource', 'event', 'webinar', 'unclassified'];
export const TYPE_CODE: Record<string, string> = {
  'research-publication': 'RP', 'technical-report': 'TR', 'policy-brief': 'PB', article: 'AR', news: 'NW',
  resource: 'RS', event: 'EV', webinar: 'WB', unclassified: 'PU',
};
export const TYPE_PLURAL: Record<string, string> = {
  'research-publication': 'Research publications', 'technical-report': 'Technical reports', 'policy-brief': 'Policy briefs',
  article: 'Articles', news: 'News', resource: 'Resources', event: 'Events', webinar: 'Webinars', unclassified: 'Other publications',
};

export const typeOf = (p: Publication) => p.type || 'unclassified';
export const yearOf = (p: Publication): number | null => {
  if (!p.date) return null;
  const y = new Date(p.date).getFullYear();
  return Number.isNaN(y) ? null : y;
};

export function formatBytes(n?: number): string | undefined {
  if (!n || n <= 0) return undefined;
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** File type label from the stored name, URL or MIME type. */
export function fileKind(f?: FileRef | null): string | undefined {
  if (!f?.url) return undefined;
  const ext = (f.name || f.url).split(/[?#]/)[0].split('.').pop()?.toLowerCase();
  if (ext && /^[a-z0-9]{2,5}$/.test(ext)) return ext.toUpperCase();
  if (f.mime?.includes('pdf')) return 'PDF';
  return 'File';
}

/** Counts shown in the hero chips, computed from the same data the list shows. */
export function libraryStats(pubs: Publication[]) {
  const years = new Set(pubs.map(yearOf).filter((y): y is number => y !== null));
  const types = new Set(pubs.map(typeOf));
  return { documents: pubs.length, types: types.size, years: years.size };
}
