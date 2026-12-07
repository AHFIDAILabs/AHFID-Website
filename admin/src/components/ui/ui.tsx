'use client';

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Inbox, Info, X } from 'lucide-react';
import { STATUS_LABEL, type Status } from '@/lib/types';
import type { ListMeta } from '@/lib/api';
import { useOnline } from '@/lib/online';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

/* ---------- Buttons ---------- */
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  /**
   * Whether the action needs the network (save, publish, delete, upload...). Defaults to true for primary and danger
   * buttons. While offline such buttons are disabled instead of failing silently.
   */
  net?: boolean;
};
export function Button({ variant = 'secondary', size = 'md', net, className, disabled, title, ...p }: BtnProps) {
  const online = useOnline();
  const blocked = !online && (net ?? (variant === 'primary' || variant === 'danger'));
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap';
  const sizes = size === 'sm' ? 'px-2.5 py-1.5 text-[13px]' : 'px-3.5 py-2 text-sm';
  const variants = {
    primary: 'bg-red text-white shadow-sm hover:bg-red-mid',
    secondary: 'border border-line bg-white text-charcoal hover:bg-surface',
    danger: 'border border-error bg-white text-error hover:bg-red-tint',
    ghost: 'text-charcoal hover:bg-line/60',
  }[variant];
  return (
    <button type="button" {...p} disabled={disabled || blocked} title={blocked ? 'You are offline. This action needs a connection.' : title} className={cx(base, sizes, variants, className)} />
  );
}

/* ---------- Badges ---------- */
const statusColors: Record<Status, string> = {
  draft: 'bg-line text-charcoal',
  review: 'bg-[#fbeed6] text-[#7a4a06]',
  published: 'bg-[#dcefe3] text-[#1d5a37]',
  archived: 'bg-white text-gray-mid border border-line',
};
export function StatusBadge({ status }: { status?: string }) {
  const s = (status || 'draft') as Status;
  return (
    <span className={cx('inline-block rounded px-2 py-0.5 text-xs font-semibold', statusColors[s] || statusColors.draft)}>
      {STATUS_LABEL[s] || s}
    </span>
  );
}
export function Tag({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'warn' | 'red' }) {
  const t = { neutral: 'bg-line text-charcoal', warn: 'bg-[#fbeed6] text-[#7a4a06]', red: 'bg-red-tint text-red' }[tone];
  return <span className={cx('inline-block rounded px-2 py-0.5 text-xs font-semibold', t)}>{children}</span>;
}

/* ---------- Skeleton / empty / error ---------- */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('skeleton', className)} />;
}
export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-white px-6 py-12 text-center">
      <span aria-hidden className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-tint text-red"><Inbox className="h-5 w-5" /></span>
      <p className="font-semibold">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-gray-mid">{children}</div>}
    </div>
  );
}
export function ErrorNote({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded border-l-4 border-error bg-red-tint px-3 py-2 text-error">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}

/* ---------- Toasts ---------- */
interface Toast {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}
const ToastCtx = createContext<(kind: Toast['kind'], text: string) => void>(() => undefined);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random();
    setItems((l) => [...l, { id, kind, text }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), kind === 'error' ? 8000 : 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2" role="region" aria-label="Notifications">
        {items.map((t) => (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className={cx(
              'pointer-events-auto flex items-start gap-2 rounded border bg-white px-3 py-2.5 shadow-md',
              t.kind === 'success' && 'border-l-4 border-success border-line',
              t.kind === 'error' && 'border-l-4 border-error border-line',
              t.kind === 'info' && 'border-l-4 border-charcoal border-line',
            )}
          >
            {t.kind === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> : t.kind === 'error' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden /> : <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
            <span className="flex-1">{t.text}</span>
            <button type="button" aria-label="Dismiss" className="rounded p-0.5 hover:bg-line" onClick={() => setItems((l) => l.filter((x) => x.id !== t.id))}>
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Modal (native <dialog>: focus trap + Esc handled by the browser) ---------- */
export function Modal({
  open, onClose, title, children, footer, wide,
}: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  if (!open) return <dialog ref={ref} />;
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className={cx('w-[calc(100vw-24px)] card p-0 text-charcoal shadow-xl', wide ? 'max-w-4xl' : 'max-w-lg')}
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 id={titleId} className="text-base font-bold">{title}</h2>
        <button type="button" aria-label="Close" className="rounded p-1 hover:bg-line" onClick={onClose}><X className="h-5 w-5" aria-hidden /></button>
      </div>
      <div className="max-h-[70vh] overflow-y-auto px-4 py-4">{children}</div>
      {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface px-4 py-3">{footer}</div>}
    </dialog>
  );
}

interface ConfirmOpts { title: string; body: React.ReactNode; confirmLabel: string; danger?: boolean }
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const done = (v: boolean) => { state?.resolve(v); setState(null); };
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      <Modal
        open={!!state}
        onClose={() => done(false)}
        title={state?.title || ''}
        footer={
          <>
            <Button onClick={() => done(false)}>Cancel</Button>
            <Button variant={state?.danger ? 'danger' : 'primary'} onClick={() => done(true)}>{state?.confirmLabel}</Button>
          </>
        }
      >
        <div>{state?.body}</div>
      </Modal>
    </ConfirmCtx.Provider>
  );
}

/* ---------- Unsaved changes guard ---------- */
const DirtyCtx = createContext<{ setDirty: (v: boolean) => void; isDirty: () => boolean }>({ setDirty: () => undefined, isDirty: () => false });
export const useDirtyFlag = () => useContext(DirtyCtx);

export function DirtyProvider({ children }: { children: React.ReactNode }) {
  const dirty = useRef(false);
  const setDirty = useCallback((v: boolean) => { dirty.current = v; }, []);
  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) { e.preventDefault(); e.returnValue = ''; }
    };
    // In-app links: ask before leaving a form with unsaved changes.
    const click = (e: MouseEvent) => {
      if (!dirty.current || e.defaultPrevented) return;
      const a = (e.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.origin !== window.location.origin) return;
      if (!window.confirm('You have unsaved changes. Leave this page and discard them?')) {
        e.preventDefault();
        e.stopPropagation();
      } else {
        dirty.current = false;
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', click, true);
    };
  }, []);
  const isDirty = useCallback(() => dirty.current, []);
  const value = useMemo(() => ({ setDirty, isDirty }), [setDirty, isDirty]);
  return <DirtyCtx.Provider value={value}>{children}</DirtyCtx.Provider>;
}

/* ---------- Pagination ---------- */
export function Pagination({ meta, onPage }: { meta: ListMeta; onPage: (p: number) => void }) {
  if (meta.pages <= 1) return <p className="text-gray-mid">{meta.total} {meta.total === 1 ? 'record' : 'records'}</p>;
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.total, meta.page * meta.limit);
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-gray-mid">{from}–{to} of {meta.total}</p>
      <div className="flex items-center gap-1">
        <Button size="sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" aria-hidden /></Button>
        <span className="px-2">Page {meta.page} of {meta.pages}</span>
        <Button size="sm" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" aria-hidden /></Button>
      </div>
    </nav>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="flex gap-3">
        <span aria-hidden className="mt-1 h-8 w-1 flex-none rounded bg-red" />
        <div>
          <h1 className="text-2xl font-extrabold leading-tight">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-gray-mid">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
