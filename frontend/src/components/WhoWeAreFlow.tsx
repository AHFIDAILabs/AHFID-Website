'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowRight, ChartColumn, Check, Eye, Landmark, MessagesSquare, PackageCheck, PencilRuler, Search, ShieldCheck, Sprout, type LucideIcon } from 'lucide-react';
import { Section } from '@/components/ui';
import { iconFor } from '@/lib/icons';
import { cx } from '@/lib/utils';

export interface FlowCapability { _id: string; title: string; slug: string; icon?: string; summary?: string; competencies?: string[] }
export interface FlowStep { title: string; body?: string }
export interface FlowOutcomes { eyebrow?: string; intro?: string; items?: { title: string; body?: string }[] }

const OUTCOME_ICONS: LucideIcon[] = [Eye, ChartColumn, Landmark, ShieldCheck];
const STEP_ICONS: LucideIcon[] = [Search, PencilRuler, PackageCheck, MessagesSquare, Sprout];
const vi = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;

/** Adds `is-in` state once the block is mostly in view. Reduced motion, or no observer, shows everything at once. */
function useInView<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(true); return; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setShown(true); io.disconnect(); } }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, shown] as const;
}

function StageHead({ index, label, intro }: { index: number; label: string; intro?: string }) {
  return (
    <div className="wf-item mb-9 max-w-3xl md:mb-11" style={vi(0)}>
      <p className="flex items-center gap-3 text-[12px] font-extrabold uppercase tracking-[0.18em] text-brand">
        <span>{String(index).padStart(2, '0')}</span>
        <span aria-hidden="true" className="h-px w-10 bg-brand" />
      </p>
      <h2 className="mt-3 text-[28px] font-extrabold leading-[1.12] tracking-[-0.02em] md:text-[34px]">{label}</h2>
      {intro && <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">{intro}</p>}
    </div>
  );
}

/**
 * "Who we are", continued: what we do, how we work, what partners get. Three bands, one idea each:
 * a selector with detail, a rail that draws itself, and a plain ledger.
 */
export function WhoWeAreFlow({ capabilities, steps, outcomes }: { capabilities: FlowCapability[]; steps: FlowStep[]; outcomes?: FlowOutcomes }) {
  const outcomeItems = outcomes?.items ?? [];
  let n = 0;
  return (
    <>
      {capabilities.length > 0 && (
        <Section tone="surface">
          <WhatWeDo index={++n} capabilities={capabilities} />
        </Section>
      )}
      {steps.length > 0 && (
        <Section>
          <HowWeWork index={++n} steps={steps.slice(0, 5)} />
        </Section>
      )}
      {outcomeItems.length > 0 && (
        <Section tone="surface">
          <WhatPartnersGet index={++n} outcomes={outcomes!} />
        </Section>
      )}
    </>
  );
}

/* ---------------------------------- 1. What we do ---------------------------------- */
function WhatWeDo({ index, capabilities }: { index: number; capabilities: FlowCapability[] }) {
  const [ref, shown] = useInView<HTMLDivElement>();
  const [sel, setSel] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const count = capabilities.length;
  const cur = capabilities[Math.min(sel, count - 1)];
  const CurIcon = iconFor(cur.icon);

  const move = (i: number) => { const k = (i + count) % count; setSel(k); tabs.current[k]?.focus(); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); move(sel + 1); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); move(sel - 1); }
    else if (e.key === 'Home') { e.preventDefault(); move(0); }
    else if (e.key === 'End') { e.preventDefault(); move(count - 1); }
  };

  return (
    <div ref={ref} className={cx('wf', shown && 'is-in')}>
      <StageHead index={index} label="What we do" />
      <div className="grid gap-5 lg:grid-cols-12 lg:gap-8">
        <div role="tablist" aria-orientation="vertical" aria-label="What we do" onKeyDown={onKey} className="grid gap-2 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {capabilities.map((cap, i) => {
            const Icon = iconFor(cap.icon);
            const on = i === sel;
            return (
              <button
                key={cap._id}
                ref={(el) => { tabs.current[i] = el; }}
                type="button"
                role="tab"
                id={`wwd-tab-${i}`}
                aria-selected={on}
                aria-controls="wwd-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => setSel(i)}
                onMouseEnter={() => setSel(i)}
                style={vi(i + 1)}
                className={cx('wf-item wf-tab group relative flex items-center gap-3.5 rounded-lg p-3.5 text-left', on ? 'is-on bg-white shadow-soft' : 'bg-transparent hover:bg-white/70')}
              >
                <span aria-hidden="true" className="wf-tab-bar absolute inset-y-2 left-0 w-1 rounded-full bg-brand" />
                <span className={cx('flex h-11 w-11 flex-none items-center justify-center rounded-lg transition-colors duration-200', on ? 'bg-brand text-white' : 'bg-[#f6e4e5] text-brand')}>
                  <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="text-[15px] font-bold leading-snug text-ink">{cap.title}</span>
                <ArrowRight size={16} aria-hidden="true" className={cx('ml-auto hidden flex-none text-brand transition-all duration-200 lg:block', on ? 'translate-x-0 opacity-100' : '-translate-x-1 opacity-0')} />
              </button>
            );
          })}
        </div>

        <div role="tabpanel" id="wwd-panel" aria-labelledby={`wwd-tab-${sel}`} className="wf-item rounded-lg border-t-4 border-brand bg-white p-6 shadow-card md:p-8 lg:col-span-7 lg:min-h-[400px]" style={vi(2)}>
          <div key={sel} className="fade-swap">
            <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-brand text-white"><CurIcon size={28} strokeWidth={1.6} aria-hidden="true" /></span>
            <h3 className="mt-5 text-[22px] font-extrabold leading-tight md:text-[24px]">{cur.title}</h3>
            {cur.summary && <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-muted">{cur.summary}</p>}
            {cur.competencies && cur.competencies.length > 0 && (
              <>
                <p className="mt-6 text-[12px] font-extrabold uppercase tracking-[0.16em] text-ink">What this covers</p>
                <ul className="mt-3 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
                  {cur.competencies.map((c) => (
                    <li key={c} className="flex items-start gap-2.5 text-[15px] leading-snug text-ink">
                      <Check size={16} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 flex-none text-brand" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <Link href={`/what-we-do/${cur.slug}/`} className="group mt-7 inline-flex items-center gap-2 text-[15px] font-bold text-brand hover:text-brand-dark">
              Explore this service
              <ArrowRight size={17} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- 2. How we work ---------------------------------- */
function HowWeWork({ index, steps }: { index: number; steps: FlowStep[] }) {
  const [ref, shown] = useInView<HTMLDivElement>();
  const [hot, setHot] = useState<number | null>(null);
  const n = steps.length;
  const reach = hot ?? n - 1; // furthest step the rail has reached
  const p = n > 1 ? reach / (n - 1) : 1;

  return (
    <div ref={ref} className={cx('wf', shown && 'is-in')}>
      <StageHead index={index} label="How we work" />
      <ol className="relative grid gap-9 md:grid-cols-5 md:gap-5" onMouseLeave={() => setHot(null)}>
        {/* Rail: horizontal on desktop, vertical on phones. It draws in once, then follows the step under the pointer. */}
        <span aria-hidden="true" className="absolute left-[10%] right-[10%] top-7 hidden h-[3px] rounded-full bg-line md:block">
          <span className="block h-full w-full origin-left rounded-full bg-brand transition-transform duration-[900ms] ease-out" style={{ transform: `scaleX(${shown ? p : 0})`, transitionDuration: hot === null ? '1400ms' : '450ms' }} />
        </span>
        <span aria-hidden="true" className="absolute bottom-7 left-[26.5px] top-7 w-[3px] rounded-full bg-line md:hidden">
          <span className="block h-full w-full origin-top rounded-full bg-brand transition-transform ease-out" style={{ transform: `scaleY(${shown ? p : 0})`, transitionDuration: hot === null ? '1400ms' : '450ms' }} />
        </span>

        {steps.map((s, i) => {
          const Icon = STEP_ICONS[i % STEP_ICONS.length];
          const reached = shown && i <= reach;
          return (
            <li key={s.title} className="wf-item relative flex items-start gap-5 md:flex-col md:items-center md:gap-4 md:text-center" style={vi(i + 1)} onMouseEnter={() => setHot(i)}>
              <span
                className={cx('relative z-10 flex h-14 w-14 flex-none items-center justify-center rounded-full border-[3px] transition-[background-color,border-color,color,transform,box-shadow] duration-500', reached ? 'border-brand bg-brand text-white' : 'border-line bg-white text-muted', hot === i && 'scale-110 shadow-card')}
                style={{ transitionDelay: hot === null && shown ? `${i * 260}ms` : '0ms' }}
              >
                <Icon size={24} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0 pt-1 md:pt-0">
                <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-brand">Step {i + 1}</p>
                <h3 className="mt-1 text-[19px] font-extrabold leading-tight">{s.title}</h3>
                {s.body && <p className="mt-2 max-w-[17rem] text-[14.5px] leading-relaxed text-muted md:mx-auto">{s.body}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ---------------------------------- 3. What partners get ---------------------------------- */
function WhatPartnersGet({ index, outcomes }: { index: number; outcomes: FlowOutcomes }) {
  const [ref, shown] = useInView<HTMLDivElement>();
  const items = outcomes.items ?? [];
  return (
    <div ref={ref} className={cx('wf', shown && 'is-in')}>
      <StageHead index={index} label={outcomes.eyebrow || 'What partners get'} intro={outcomes.intro} />
      <ul className="border-t border-line">
        {items.map((o, i) => {
          const Icon = OUTCOME_ICONS[i % OUTCOME_ICONS.length];
          return (
            <li key={o.title} className="wf-item group relative grid gap-3 border-b border-line px-1 py-6 transition-colors duration-200 hover:bg-white md:grid-cols-12 md:items-center md:gap-8 md:px-5 md:py-7" style={vi(i + 1)}>
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 origin-top scale-y-0 bg-brand transition-transform duration-300 group-hover:scale-y-100" />
              <div className="flex items-center gap-4 md:col-span-5">
                <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#f6e4e5] text-brand transition-colors duration-200 group-hover:bg-brand group-hover:text-white">
                  <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h3 className="text-[19px] font-extrabold leading-snug">{o.title}</h3>
              </div>
              {o.body && <p className="text-[15.5px] leading-relaxed text-muted md:col-span-7">{o.body}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
