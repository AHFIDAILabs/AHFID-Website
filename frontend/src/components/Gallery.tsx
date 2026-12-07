'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cld, srcSet } from '@/lib/img';
import { cx } from '@/lib/utils';

export interface GalleryItem { src: string; alt?: string; caption?: string }

/** Layout classes for a block of up to three photographs. Blocks alternate so the grid scales from 3 to 18+ items. */
function blockClasses(count: number, blockIndex: number): string[] {
  if (count === 1) return ['md:col-span-12 md:row-span-3'];
  if (count === 2) return ['md:col-span-6 md:row-span-3', 'md:col-span-6 md:row-span-3'];
  return blockIndex % 2 === 0
    ? ['md:col-span-7 md:row-span-4', 'md:col-span-5 md:row-span-2', 'md:col-span-5 md:row-span-2']
    : ['md:col-span-5 md:row-span-2', 'md:col-span-7 md:row-span-4', 'md:col-span-5 md:row-span-2'];
}

export function Gallery({ items }: { items: GalleryItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const list = items.filter((i) => i?.src);
  if (!list.length) return null;

  const blocks: { start: number; items: GalleryItem[] }[] = [];
  for (let i = 0; i < list.length; i += 3) blocks.push({ start: i, items: list.slice(i, i + 3) });

  return (
    <>
      <div className="space-y-4">
        {blocks.map((b, bi) => {
          const cls = blockClasses(b.items.length, bi);
          return (
            <ul key={b.start} className="grid gap-4 md:auto-rows-[140px] md:grid-cols-12 md:grid-flow-dense">
              {b.items.map((it, k) => {
                const idx = b.start + k;
                return (
                  <li key={idx} className={cx('aspect-[4/3] md:aspect-auto', cls[k])}>
                    <button
                      type="button"
                      onClick={(e) => { trigger.current = e.currentTarget; setOpen(idx); }}
                      className="lift group relative block h-full w-full overflow-hidden rounded-lg bg-surface text-left shadow-soft"
                      aria-label={`Open photograph: ${it.caption || it.alt || `${idx + 1} of ${list.length}`}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cld(it.src, 900)} srcSet={srcSet(it.src, [600, 900, 1400])} sizes="(min-width:768px) 60vw, 100vw"
                        width={1024} height={683} alt={it.alt ?? ''} loading="lazy" decoding="async" className="h-full w-full object-cover"
                      />
                      {it.caption && (
                        <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-[rgba(24,24,24,0.82)] px-4 py-3 text-[13px] font-semibold leading-snug text-white md:text-[14px]">{it.caption}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          );
        })}
      </div>
      {open !== null && (
        <Lightbox
          items={list}
          index={open}
          onIndex={setOpen}
          onClose={() => { setOpen(null); setTimeout(() => trigger.current?.focus(), 0); }}
        />
      )}
    </>
  );
}

function Lightbox({ items, index, onIndex, onClose }: { items: GalleryItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const item = items[index];

  const step = useCallback((d: number) => onIndex((index + d + items.length) % items.length), [index, items.length, onIndex]);

  useEffect(() => {
    closeBtn.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'Tab' && ref.current) {
        // Focus trap: cycle through the dialog's buttons only
        const f = Array.from(ref.current.querySelectorAll<HTMLElement>('button:not([disabled])'));
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!ref.current.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, step]);

  const btn = 'flex h-12 w-12 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20';
  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Photograph viewer"
      className="on-dark fixed inset-0 z-[70] flex flex-col bg-[rgba(18,18,18,0.94)] text-white"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="flex items-center justify-between px-4 py-3 md:px-8">
        <p className="text-[14px] font-semibold tracking-wide" aria-live="polite">{index + 1} of {items.length}</p>
        <button ref={closeBtn} type="button" onClick={onClose} aria-label="Close viewer" className={btn}><X size={22} aria-hidden="true" /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-20" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        {items.length > 1 && <button type="button" onClick={() => step(-1)} aria-label="Previous photograph" className={cx(btn, 'absolute left-2 z-10 md:left-6')}><ChevronLeft size={24} aria-hidden="true" /></button>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cld(item.src, 1800)} width={1024} height={683} alt={item.alt ?? ''} className="max-h-full max-w-full rounded-lg object-contain" />
        {items.length > 1 && <button type="button" onClick={() => step(1)} aria-label="Next photograph" className={cx(btn, 'absolute right-2 z-10 md:right-6')}><ChevronRight size={24} aria-hidden="true" /></button>}
      </div>
      <div className="mx-auto max-w-4xl px-4 py-5 text-center md:px-8">
        {item.caption && <p className="text-[16px] font-semibold leading-snug md:text-[17px]">{item.caption}</p>}
        {item.alt && item.alt !== item.caption && <p className="mt-1 text-[14px] text-white/80">{item.alt}</p>}
      </div>
    </div>
  );
}
