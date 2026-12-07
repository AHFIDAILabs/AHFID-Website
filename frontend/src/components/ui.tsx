import Link from 'next/link';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cld, srcSet } from '@/lib/img';
import { cx } from '@/lib/utils';
import type { Img as ImgT } from '@/lib/types';

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('container-page', className)}>{children}</div>;
}

export function Section({ children, className, tone = 'white', id, lg }: {
  children: ReactNode; className?: string; tone?: 'white' | 'surface' | 'ink' | 'charcoal'; id?: string; lg?: boolean;
}) {
  return (
    <section id={id} data-reveal className={cx(lg ? 'section-lg' : 'section', tone === 'surface' && 'bg-surface', tone === 'ink' && 'bg-ink-deep text-white on-dark', tone === 'charcoal' && 'bg-ink text-white on-dark', className)}>
      <Container>{children}</Container>
    </section>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="t-eyebrow">{children}</p>;
}

export function SectionHead({ eyebrow, title, intro, action }: { eyebrow?: string; title: string; intro?: string; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-col gap-4 md:mb-14 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className={cx('t-section text-balance', eyebrow && 'mt-4')}>{title}</h2>
        {intro && <p className="t-lead mt-4 text-muted">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

export function ArrowLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cx('link inline-flex min-h-11 items-center gap-1.5', className)}>
      {children}
      <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

export function ButtonLink({ href, children, variant = 'primary', className, external }: {
  href: string; children: ReactNode; variant?: 'primary' | 'secondary' | 'ghost-light'; className?: string; external?: boolean;
}) {
  const cls = cx('btn', `btn-${variant}`, className);
  if (external) return <a href={href} className={cls} target="_blank" rel="noopener noreferrer">{children}</a>;
  return <Link href={href} className={cls}>{children}</Link>;
}

/** Responsive Cloudinary image with explicit dimensions. Other URLs pass through unchanged. */
export function Picture({ img, sizes = '100vw', widths = [480, 800, 1200, 1600], className, priority, ratio, alt }: {
  img: ImgT | null | undefined; sizes?: string; widths?: number[]; className?: string; priority?: boolean; ratio?: string; alt?: string;
}) {
  if (!img?.url) return null;
  const w = img.width || 1200;
  const h = img.height || 800;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={cld(img.url, widths[Math.min(1, widths.length - 1)])}
      srcSet={srcSet(img.url, widths)}
      sizes={sizes}
      width={w}
      height={h}
      alt={alt ?? img.alt ?? ''}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      className={cx('h-full w-full object-cover', className)}
      style={ratio ? { aspectRatio: ratio } : undefined}
    />
  );
}

/** Quiet neutral block used when a record has no image. Never a fake photo. */
export function NoImage({ icon: Icon, label, className }: { icon: LucideIcon; label?: string; className?: string }) {
  return (
    <div className={cx('flex items-center justify-center bg-surface text-faint', className)} aria-hidden="true">
      <div className="flex flex-col items-center gap-2">
        <Icon size={28} strokeWidth={1.5} />
        {label && <span className="t-small max-w-[16ch] truncate text-muted">{label}</span>}
      </div>
    </div>
  );
}

export function Tag({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'brand' }) {
  return (
    <span className={cx('inline-block rounded px-2 py-0.5 text-[12px] font-semibold', tone === 'brand' ? 'tag-brand' : 'bg-surface text-ink ring-1 ring-line')}>
      {children}
    </span>
  );
}

export function Stat({ value, label, dark }: { value: string; label: string; dark?: boolean }) {
  return (
    <div>
      <p className={cx('text-[30px] font-extrabold leading-none tracking-tight md:text-[44px]', dark ? 'text-white' : 'text-brand')}>{value}</p>
      <p className={cx('t-small mt-2', dark ? 'text-white/85' : 'text-muted')}>{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-8 md:p-10">
      <Icon size={28} strokeWidth={1.5} className="mb-4 text-muted" aria-hidden="true" />
      <h3 className="t-sub mb-2">{title}</h3>
      {children && <div className="text-muted">{children}</div>}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="t-small mb-6 text-muted">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {it.href && i < items.length - 1 ? (
              <Link href={it.href} className="underline-offset-2 hover:underline">{it.label}</Link>
            ) : (
              <span aria-current={i === items.length - 1 ? 'page' : undefined} className={i === items.length - 1 ? 'bc-current border-b-2 border-brand pb-0.5 text-ink' : undefined}>{it.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Dark charcoal band used at the top of every inner page. An optional real photo sits behind a scrim. */
export function HeroBand({ children, image, className }: { children: ReactNode; image?: ImgT | null; className?: string }) {
  return (
    <header data-spot className={cx('hero-band on-dark relative isolate overflow-hidden bg-ink-deep text-white', className)}>
      {image?.url && (
        <>
          <div className="absolute inset-0 -z-10"><Picture img={image} priority widths={[800, 1280, 1920]} sizes="100vw" alt="" /></div>
          <div className="absolute inset-0 -z-10 bg-[rgba(24,24,24,0.72)]" aria-hidden="true" />
        </>
      )}
      <Container className="py-10 md:py-[60px]"><div className="hero-in">{children}</div></Container>
      <span aria-hidden="true" className="hero-band__accent" />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-brand" />
    </header>
  );
}

export function PageHeader({ eyebrow, title, intro, crumbs, children, image }: {
  eyebrow?: string; title: string; intro?: string; crumbs?: { label: string; href?: string }[]; children?: ReactNode; image?: ImgT | null;
}) {
  return (
    <HeroBand image={image}>
      {crumbs && <Breadcrumbs items={crumbs} />}
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1 className={cx('t-page max-w-4xl text-balance', eyebrow && 'mt-4')}>{title}</h1>
      {intro && <p className="t-lead mt-5 max-w-3xl text-muted">{intro}</p>}
      {children}
    </HeroBand>
  );
}

/** Splits CMS body text into paragraphs and "- " bullet lists. */
export function RichText({ text, className }: { text?: string; className?: string }) {
  if (!text) return null;
  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className={cx('prose-ahfid', className)}>
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
          return <ul key={i}>{lines.map((l, j) => <li key={j}>{l.replace(/^\s*[-*•]\s+/, '')}</li>)}</ul>;
        }
        if (/^#{2,3}\s/.test(b)) {
          const lvl = b.startsWith('###') ? 3 : 2;
          const t = b.replace(/^#{2,3}\s+/, '');
          return lvl === 3 ? <h3 key={i}>{t}</h3> : <h2 key={i}>{t}</h2>;
        }
        return <p key={i}>{b}</p>;
      })}
    </div>
  );
}

export function BulletList({ items, className }: { items?: string[]; className?: string }) {
  if (!items?.length) return null;
  return (
    <ul className={cx('space-y-2', className)}>
      {items.map((t, i) => (
        <li key={i} className="flex gap-3">
          <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 flex-none rounded-full bg-brand" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}
