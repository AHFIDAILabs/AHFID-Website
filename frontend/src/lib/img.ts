/**
 * Inserts Cloudinary delivery transformations (format/quality/width) into an upload URL.
 * Any other URL (local upload, external) is returned unchanged.
 */
export function cld(url: string | undefined | null, width: number, extra = ''): string {
  if (!url) return '';
  const marker = '/image/upload/';
  const i = url.indexOf(marker);
  if (!url.includes('res.cloudinary.com') || i === -1) return url;
  const t = `f_auto,q_auto,w_${Math.round(width)}${extra ? `,${extra}` : ''}`;
  return `${url.slice(0, i + marker.length)}${t}/${url.slice(i + marker.length)}`;
}

export function srcSet(url: string | undefined | null, widths: number[], extra = ''): string | undefined {
  if (!url || !url.includes('res.cloudinary.com')) return undefined;
  return widths.map((w) => `${cld(url, w, extra)} ${w}w`).join(', ');
}
