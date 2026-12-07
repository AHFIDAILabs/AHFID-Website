'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface Entry { href: string; title: string }

/** Lists pages the visitor has already opened (read from the page cache), so they can be revisited offline. */
export function CachedPages() {
  const [pages, setPages] = useState<Entry[] | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!('caches' in window)) { setPages([]); return; }
        const cache = await caches.open('ahfid-pages');
        const keys = await cache.keys();
        const entries: Entry[] = [];
        for (const req of keys.slice(-12).reverse()) {
          const u = new URL(req.url);
          if (u.origin !== location.origin || u.pathname === '/offline/' || u.pathname === '/') continue;
          const res = await cache.match(req);
          const text = res ? await res.text() : '';
          const m = text.match(/<title[^>]*>([^<]*)<\/title>/i);
          entries.push({ href: u.pathname + u.search, title: (m?.[1] || u.pathname).replace(/\s*\|\s*AHFID\s*$/, '') });
        }
        if (alive) setPages(entries);
      } catch {
        if (alive) setPages([]);
      }
    })();
    return () => { alive = false; };
  }, []);

  if (pages === null) return null;
  return (
    <section aria-labelledby="cached-pages-title" className="mt-10">
      <h2 id="cached-pages-title" className="t-section mb-3">Pages you can still open</h2>
      <ul className="divide-y divide-line border-y border-line">
        <li><Link href="/" className="link flex min-h-12 items-center">Home</Link></li>
        {pages.map((p) => (
          <li key={p.href}><Link href={p.href} className="link flex min-h-12 items-center">{p.title}</Link></li>
        ))}
      </ul>
      {pages.length === 0 && <p className="t-small mt-3 text-muted">Pages you visit while online are saved here for offline use.</p>}
    </section>
  );
}
