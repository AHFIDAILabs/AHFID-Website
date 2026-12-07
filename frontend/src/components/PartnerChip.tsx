'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';

const HIDDEN_ON = ['/get-involved', '/contact', '/offline', '/search'];
const KEY = 'ahfid-chip-dismissed';

/** Small dismissible "Partner with us" chip that appears after 60% scroll. Hidden on form pages and while a field has focus. */
export function PartnerChip() {
  const pathname = usePathname() || '/';
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    try { setDismissed(sessionStorage.getItem(KEY) === '1'); } catch { setDismissed(false); }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setVisible(max > 0 && window.scrollY / max > 0.6);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const onIn = (e: FocusEvent) => { if ((e.target as HTMLElement)?.matches?.('input, textarea, select')) setTyping(true); };
    const onOut = () => setTyping(false);
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
    };
  }, [pathname]);

  if (dismissed || !visible || typing || HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;

  return (
    <div className="on-dark menu-fade fixed bottom-4 right-4 z-30 flex items-center overflow-hidden rounded-lg bg-ink-deep text-white shadow-card">
      <Link href="/get-involved/partner-with-us/" className="flex min-h-12 items-center gap-2 pl-4 pr-3 text-[15px] font-semibold hover:underline">
        Partner with us<ArrowRight size={16} aria-hidden="true" />
      </Link>
      <button
        type="button"
        aria-label="Dismiss this prompt"
        onClick={() => { setDismissed(true); try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ } }}
        className="flex h-12 w-11 items-center justify-center border-l border-white/20 hover:bg-white/10"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
