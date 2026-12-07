'use client';

import { useEffect, useRef, useState } from 'react';
import type { Stat as StatT } from '@/lib/types';
import { Container } from './ui';

/** "1,500+" -> { n: 1500, comma: true, rest: "+" }. Values that do not start with a digit ("Since 2020") are not counted. */
function parseCount(value: string) {
  const m = value.match(/^(\d[\d,]*)(.*)$/s);
  if (!m) return null;
  return { n: parseInt(m[1].replace(/,/g, ''), 10), comma: m[1].includes(','), rest: m[2] };
}

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts up from zero once `run` is true. Server output and no-JS visitors always see the final value. */
function CountUp({ value, run }: { value: string; run: boolean }) {
  const parsed = parseCount(value);
  const [current, setCurrent] = useState<number | null>(null);

  useEffect(() => {
    if (!run || !parsed || parsed.n < 2 || prefersReducedMotion()) return;
    const total = 1100;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / total);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out
      setCurrent(Math.round(parsed.n * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else setCurrent(null);
    };
    setCurrent(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, value]);

  if (!parsed || current === null) return <>{value}</>;
  return <>{(parsed.comma ? current.toLocaleString('en-US') : String(current)) + parsed.rest}</>;
}

/** Compact white stat cards that overlap the hero's bottom edge. Numbers come from verified settings only. */
export function StatCards({ stats }: { stats: StatT[] }) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window) || prefersReducedMotion()) { setShown(true); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setShown(true); io.disconnect(); }
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!stats.length) return <div id="after-hero" />;
  return (
    <section ref={ref} id="after-hero" aria-label="AHFID at a glance" className="relative z-10 -mt-12 scroll-mt-24 md:-mt-12">
      <Container>
        <dl className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          {stats.slice(0, 4).map((s, i) => (
            <div
              key={s.label}
              className={`stat-card group relative overflow-hidden rounded-lg border-t-[3px] border-brand bg-white px-4 py-3.5 md:px-5 md:py-4 ${shown ? 'is-in' : ''}`}
              style={{ ['--d' as string]: `${i * 110}ms` }}
            >
              <dt className="sr-only">{s.label}</dt>
              <dd>
                {/* The animated figure is hidden from assistive technology; the final value is read instead. */}
                <p className="text-[24px] font-extrabold leading-none tracking-tight text-brand md:text-[28px]">
                  <span aria-hidden="true" className="whitespace-nowrap"><CountUp value={s.value} run={shown} /></span>
                  <span className="sr-only">{s.value}</span>
                </p>
                <p className="mt-2 text-[12px] leading-snug text-muted transition-colors duration-200 group-hover:text-ink md:text-[13px]">{s.label}</p>
              </dd>
              <span aria-hidden="true" className="stat-sweep" />
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
