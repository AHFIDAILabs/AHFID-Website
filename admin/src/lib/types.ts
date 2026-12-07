export type Status = 'draft' | 'review' | 'published' | 'archived';
export const STATUSES: Status[] = ['draft', 'review', 'published', 'archived'];
export const STATUS_LABEL: Record<Status, string> = {
  draft: 'Draft',
  review: 'In review',
  published: 'Published',
  archived: 'Archived',
};

export interface ImageRef {
  url: string;
  publicId?: string;
  alt?: string;
  width?: number;
  height?: number;
}
export interface FileRef {
  url: string;
  publicId?: string;
  name?: string;
  bytes?: number;
  mime?: string;
}
export interface MediaItem {
  _id: string;
  name?: string;
  url: string;
  publicId?: string;
  resourceType: 'image' | 'video' | 'raw';
  mime?: string;
  bytes?: number;
  width?: number;
  height?: number;
  alt?: string;
  createdAt?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Doc = Record<string, any> & { _id: string };

export function formatBytes(n?: number): string {
  if (!n) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
export function formatDate(d?: string | Date | null): string {
  if (!d) return '';
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return '';
  return x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
export function formatDateTime(d?: string | Date | null): string {
  if (!d) return '';
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return '';
  return x.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
