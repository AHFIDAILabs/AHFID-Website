'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUp } from 'lucide-react';
import { cx } from '@/lib/utils';

/** Elements the pointer treats as "something you can press": the cursor ring grows over them. */
const HOT = 'a[href], button, [role="button"], summary, label, select, .lift, [data-magnetic]';
const TEXTY = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]), textarea';

/**
 * Site-wide motion, in one place and deliberately small:
 *  - scroll reveal: `[data-reveal]` blocks fade up once, the first time they scroll into view
 *  - scroll progress line and a back-to-top button
 *  - for mouse users only (and never with reduced motion): magnetic buttons, a spotlight on dark sections that lights
 *    nearby card borders, gently tilting cards, and a soft cursor ring that grows over clickable things.
 * One throttled pointer listener drives all of the pointer effects. The native cursor is never hidden.
 */
export function Interactions() {
  const pathname = usePathname();
  const bar = useRef<HTMLDivElement | null>(null);
  const ring = useRef<HTMLDivElement | null>(null);
  const dot = useRef<HTMLDivElement | null>(null);
  const [showTop, setShowTop] = useState(false);
  const [fine, setFine] = useState(false);

  /* ---- Scroll reveal. Re-scans on every route change; each block animates once. ---- */
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-visible)'));
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    // A block that already contains its own Reveal pieces lets them do the animating.
    els.forEach((el) => (el.querySelector('.reveal') ? el.classList.add('is-visible') : io.observe(el)));
    return () => io.disconnect();
  }, [pathname]);

  /* ---- Scroll progress line and back-to-top ---- */
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      setShowTop((s) => (s ? window.scrollY > 500 : window.scrollY > 800));
      // A fast jump (back-to-top, anchor, End key) can skip blocks entirely; anything now above the fold is shown.
      document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-visible)').forEach((el) => {
        if (el.getBoundingClientRect().bottom < 0) el.classList.add('is-visible');
      });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  /* ---- Pointer effects: mouse only, no reduced motion ---- */
  useEffect(() => {
    const ok = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setFine(ok);
    if (!ok) return;

    let px = -100, py = -100;
    let rx = -100, ry = -100; // the ring eases towards the pointer
    let target: Element | null = null;
    let seen = false;
    let raf = 0;
    let tilted: HTMLElement | null = null;

    const resetTilt = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
    };

    const tick = () => {
      raf = 0;

      // Magnetic buttons: pulled gently towards the pointer when it is near, released when it leaves.
      document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
        const r = el.getBoundingClientRect();
        const dx = px - (r.left + r.width / 2);
        const dy = py - (r.top + r.height / 2);
        const reach = Math.max(r.width, r.height) / 2 + 70;
        if (Math.hypot(dx, dy) < reach) {
          el.classList.add('is-pulled');
          el.style.translate = `${(dx * 0.28).toFixed(1)}px ${(dy * 0.4).toFixed(1)}px`;
        } else if (el.classList.contains('is-pulled')) {
          el.classList.remove('is-pulled');
          el.style.translate = '';
        }
      });

      // Spotlight: a soft circle of light on dark sections, and a bright edge on nearby cards.
      document.querySelectorAll<HTMLElement>('[data-spot]').forEach((sec) => {
        const r = sec.getBoundingClientRect();
        const inside = px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
        sec.classList.toggle('is-lit', inside);
        if (!inside) return;
        sec.style.setProperty('--mx', `${(px - r.left).toFixed(0)}px`);
        sec.style.setProperty('--my', `${(py - r.top).toFixed(0)}px`);
        sec.querySelectorAll<HTMLElement>('.spot-card').forEach((c) => {
          const cr = c.getBoundingClientRect();
          c.style.setProperty('--x', `${(px - cr.left).toFixed(0)}px`);
          c.style.setProperty('--y', `${(py - cr.top).toFixed(0)}px`);
        });
      });

      // Tilt: the card under the pointer leans towards it (a few degrees at most).
      const card = target?.closest?.('.lift') as HTMLElement | null;
      if (card !== tilted) { resetTilt(tilted); tilted = card; }
      if (card) {
        const r = card.getBoundingClientRect();
        const nx = (px - r.left) / r.width - 0.5;
        const ny = (py - r.top) / r.height - 0.5;
        const amp = Math.min(7, 2400 / Math.max(r.width, r.height) + 2); // big cards lean less
        card.style.setProperty('--ry', `${(nx * amp).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${(-ny * amp).toFixed(2)}deg`);
      }

      // Cursor ring
      rx += (px - rx) * 0.22;
      ry += (py - ry) * 0.22;
      if (ring.current) ring.current.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      if (dot.current) dot.current.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      if (Math.abs(px - rx) > 0.4 || Math.abs(py - ry) > 0.4) raf = requestAnimationFrame(tick);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX; py = e.clientY; target = e.target as Element;
      if (!seen) { seen = true; rx = px; ry = py; ring.current?.classList.add('is-on'); dot.current?.classList.add('is-on'); }
      const hot = !!target.closest?.(HOT);
      const text = !!target.closest?.(TEXTY);
      ring.current?.classList.toggle('is-hot', hot && !text);
      ring.current?.classList.toggle('is-text', text);
      dot.current?.classList.toggle('is-text', text);
      schedule();
    };
    const onLeave = () => {
      px = py = -100; target = null;
      ring.current?.classList.remove('is-on'); dot.current?.classList.remove('is-on'); seen = false;
      schedule();
    };
    const onDown = () => ring.current?.classList.add('is-down');
    const onUp = () => ring.current?.classList.remove('is-down');

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      if (raf) cancelAnimationFrame(raf);
      resetTilt(tilted);
      document.querySelectorAll<HTMLElement>('[data-magnetic].is-pulled').forEach((el) => { el.classList.remove('is-pulled'); el.style.translate = ''; });
    };
  }, [pathname]);

  const toTop = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    // Keep keyboard focus somewhere sensible once the button hides itself.
    (document.getElementById('main') as HTMLElement | null)?.focus({ preventScroll: true });
  };

  return (
    <>
      <div ref={bar} aria-hidden="true" className="scroll-progress" />
      <button
        type="button"
        onClick={toTop}
        aria-label="Back to the top of the page"
        tabIndex={showTop ? 0 : -1}
        className={cx('to-top fixed bottom-20 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand shadow-card ring-1 ring-line hover:bg-brand hover:text-white md:right-6', showTop && 'is-shown')}
      >
        <ArrowUp size={20} aria-hidden="true" />
      </button>
      {fine && (
        <>
          <div ref={ring} aria-hidden="true" className="cursor-ring" />
          <div ref={dot} aria-hidden="true" className="cursor-dot" />
        </>
      )}
    </>
  );
}
