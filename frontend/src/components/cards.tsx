import { CtaBackdrop } from '@/components/CtaBackdrop';
import Link from 'next/link';
import { ArrowRight, Download, MapPin, Calendar, ExternalLink } from 'lucide-react';
import type { Person, Programme, Project, Publication, Testimonial } from '@/lib/types';
import { cx, formatDate, PUB_TYPE_LABELS, TIER_LABELS, plain } from '@/lib/utils';
import { cld } from '@/lib/img';
import { iconFor } from '@/lib/icons';
import { Container, Picture, Tag } from './ui';
import { PersonTile } from './PersonTile';

/** The title link stretches over the whole card so the entire card is one target. */
const stretch = "after:absolute after:inset-0 after:content-[''] focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-brand";

/** Image-first. Without a photograph: a quiet neutral block with a large initial. Never a fake photo. */
export function ProjectMedia({ project, large }: { project: Project; large?: boolean }) {
  if (project.heroImage?.url) return <Picture img={project.heroImage} sizes={large ? '(min-width:1024px) 640px, 100vw' : '(min-width:1024px) 400px, 100vw'} widths={[400, 700, 1000, 1400]} />;
  const Icon = iconFor(project.capability?.icon);
  const results = (project.results ?? []).filter((r) => r.value).slice(0, 3);
  // Lead card without a photograph: show the project's own result figures on charcoal (real data, not decoration)
  if (large && results.length) {
    return (
      <div className="on-dark relative h-full w-full overflow-hidden bg-ink text-white">
        <Icon size={30} strokeWidth={1.5} className="absolute left-6 top-6 text-white/70" aria-hidden="true" />
        <dl className="absolute inset-x-6 bottom-6 grid grid-cols-3 gap-4 md:inset-x-9 md:bottom-9">
          {results.map((r) => (
            <div key={r.label} className="border-t-2 border-brand pt-3">
              <dd className="text-[34px] font-extrabold leading-none tracking-tight md:text-[52px]">{r.value}</dd>
              <dt className="mt-2 text-[12px] leading-snug text-white/85 md:text-[14px]">{r.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    );
  }
  if (large) {
    const initial = (project.client || project.title).replace(/^(the|a|an)\s+/i, '').trim().charAt(0).toUpperCase();
    return (
      <div aria-hidden="true" className="relative h-full w-full overflow-hidden bg-ink">
        <Icon size={30} strokeWidth={1.5} className="absolute left-5 top-5 text-white/70" />
        <span className="absolute -bottom-[0.2em] left-5 text-[240px] font-extrabold leading-none text-white/[0.12]">{initial}</span>
      </div>
    );
  }
  return (
    <div aria-hidden="true" className="noimg">
      <Icon size={26} strokeWidth={1.5} className="relative z-10 flex-none text-brand" />
    </div>
  );
}

export function ProjectCard({ project, variant = 'default' }: { project: Project; variant?: 'default' | 'lead' | 'compact' }) {
  const tag = project.thematicAreas?.[0]?.name;
  const href = `/our-work/${project.slug}/`;

  if (variant === 'compact') {
    return (
      <article className="lift relative flex h-full overflow-hidden rounded-lg bg-white shadow-soft">
        <div className="relative w-24 flex-none self-stretch overflow-hidden sm:w-36"><div className="absolute inset-0"><ProjectMedia project={project} /></div><div className="min-h-[120px]" /></div>
        <div className="flex min-w-0 flex-1 flex-col justify-center p-4 sm:p-5">
          {tag && <p className="t-eyebrow mb-2 !text-[11px] before:!w-5">{tag}</p>}
          <h3 className="text-[16px] font-bold leading-snug sm:text-[18px]"><Link href={href} className={cx('hover:text-brand', stretch)}>{project.title}</Link></h3>
          {(project.locationText || project.periodLabel) && <p className="mt-2 line-clamp-1 text-[13px] text-muted">{[project.locationText, project.periodLabel].filter(Boolean).join(' · ')}</p>}
        </div>
      </article>
    );
  }

  const lead = variant === 'lead';
  return (
    <article className="lift relative flex h-full flex-col overflow-hidden rounded-lg bg-white shadow-soft">
      <div className={cx('overflow-hidden bg-surface',
        project.heroImage?.url ? (lead ? 'aspect-[4/3] md:aspect-[16/11]' : 'aspect-[4/3]')
          : lead ? ((project.results ?? []).some((r) => r.value) ? 'aspect-[4/3] md:aspect-[16/9]' : 'aspect-[16/9]') : 'aspect-[16/6]')}>
        <ProjectMedia project={project} large={lead} />
      </div>
      <div className={cx('flex flex-1 flex-col', lead ? 'p-6 md:p-8' : 'p-5 md:p-6')}>
        <div className="mb-3 flex flex-wrap gap-2">
          {project.caseStudy && <Tag tone="brand">Case study</Tag>}
          {tag && <Tag>{tag}</Tag>}
        </div>
        <h3 className={cx('mb-3 font-extrabold leading-tight tracking-tight', lead ? 't-section !text-[26px] md:!text-[34px]' : 't-sub')}><Link href={href} className={cx('hover:text-brand', stretch)}>{project.title}</Link></h3>
        {project.summary && <p className={cx('mb-5 text-muted', lead ? 'line-clamp-3 text-[16px]' : 'line-clamp-3 text-[15px]')}>{project.summary}</p>}
        <div className="mt-auto space-y-1 text-[14px] text-muted">
          {project.client && <p className="line-clamp-1 font-semibold text-ink">{project.client}</p>}
          {(project.locationText || project.periodLabel) && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {project.locationText && <span className="inline-flex items-center gap-1"><MapPin size={14} aria-hidden="true" />{project.locationText}</span>}
              {project.periodLabel && <span>{project.periodLabel}</span>}
            </p>
          )}
        </div>
        <p className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand" aria-hidden="true">View project<ArrowRight size={16} /></p>
      </div>
    </article>
  );
}

export function PublicationCard({ pub }: { pub: Publication }) {
  const date = formatDate(pub.date, { year: 'numeric', month: 'long' });
  return (
    <article className="lift relative flex h-full flex-col rounded-lg bg-white p-5 shadow-soft md:p-6">
      {pub.coverImage?.url && <div className="mb-4 aspect-[3/2] overflow-hidden rounded bg-surface"><Picture img={pub.coverImage} widths={[400, 700]} sizes="400px" /></div>}
      <div className="mb-3 flex items-center justify-between gap-3">
        <Tag tone="brand">{PUB_TYPE_LABELS[pub.type || 'unclassified']}</Tag>
        {pub.file?.url && <Download size={16} className="text-muted" aria-label="Download available" />}
      </div>
      <h3 className="t-sub mb-2"><Link href={`/knowledge-hub/${pub.slug}/`} className={cx('hover:text-brand', stretch)}>{pub.title}</Link></h3>
      {pub.summary && <p className="mb-4 line-clamp-3 text-[15px] text-muted">{pub.summary}</p>}
      <p className="mt-auto text-[14px] text-muted">
        {[date, pub.authors?.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}
      </p>
    </article>
  );
}

export function ProfileCard({ person }: { person: Person }) {
  return <PersonTile person={person} />;
}

export function ProgrammeCard({ programme }: { programme: Programme }) {
  return (
    <article className="lift relative flex h-full flex-col rounded-lg bg-white p-5 shadow-soft md:p-6">
      {programme.coverImage?.url ? (
        <div className="-mx-5 -mt-5 mb-5 aspect-[3/2] overflow-hidden rounded-t-lg bg-surface md:-mx-6 md:-mt-6"><Picture img={programme.coverImage} widths={[400, 700, 1000]} sizes="(min-width:1024px) 400px, 100vw" /></div>
      ) : (
        <div aria-hidden="true" className="-mx-5 -mt-5 mb-5 aspect-[16/6] overflow-hidden rounded-t-lg md:-mx-6 md:-mt-6"><div className="noimg">{programme.brand && <span className="relative z-10 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">{programme.brand}</span>}</div></div>
      )}
      <div className="mb-3 flex flex-wrap gap-2">
        {programme.brand && <Tag tone="brand">{programme.brand}</Tag>}
        {programme.dateLabel && <Tag><Calendar size={11} className="mr-1 inline" aria-hidden="true" />{programme.dateLabel}</Tag>}
      </div>
      <h3 className="t-sub mb-2"><Link href={`/programmes/${programme.slug}/`} className={cx('hover:text-brand', stretch)}>{programme.title}</Link></h3>
      {programme.summary && <p className="mb-4 line-clamp-3 text-[15px] text-muted">{programme.summary}</p>}
      <p className="mt-auto text-[14px] text-muted">{programme.format || programme.audience}</p>
    </article>
  );
}

export function CtaBanner({ text, label, href, tone = 'ink', external, images }: { text: string; label: string; href: string; tone?: 'ink' | 'surface'; external?: boolean; images?: { url: string; alt?: string }[] }) {
  const backdrop = tone === 'ink' ? (images ?? []).filter((i) => i?.url) : [];
  const btn = external
    ? <a href={href} data-magnetic className="btn btn-primary shadow-soft flex-none !min-h-12 !px-7 !text-[16px]" target="_blank" rel="noopener noreferrer">{label}<ExternalLink size={16} aria-hidden="true" /></a>
    : <Link href={href} data-magnetic className="btn btn-primary shadow-soft flex-none !min-h-12 !px-7 !text-[16px]">{label}</Link>;
  return (
    <section aria-label="Call to action" data-reveal {...(tone === 'ink' ? { 'data-spot': '' } : {})} className={cx(tone === 'ink' ? 'on-dark relative bg-ink text-white' : 'bg-surface text-ink', backdrop.length > 0 && 'isolate overflow-hidden')}>
      {backdrop.length > 0 && <CtaBackdrop images={backdrop} />}
      <Container className="flex flex-col items-start justify-between gap-6 py-8 md:flex-row md:items-center md:py-10">
        <div className="flex items-start gap-5"><span aria-hidden="true" className="mt-2 hidden h-14 w-1 flex-none rounded bg-brand md:block" /><p className="t-section max-w-2xl text-balance">{text}</p></div>
        {btn}
      </Container>
    </section>
  );
}

export { plain };
