'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { apiGet } from '@/lib/api';
import { PUB_TYPE_LABELS, TIER_LABELS, TIER_SLUGS } from '@/lib/utils';

interface Results {
  projects: { _id: string; title: string; slug: string; summary?: string; locationText?: string }[];
  people: { _id: string; name: string; slug: string; role?: string; tier: string }[];
  publications: { _id: string; title: string; slug: string; type?: string; date?: string }[];
}

export function SearchPanel({ onNavigate, onClose, autoFocus, defaultQuery = '' }: {
  onNavigate?: () => void; onClose?: () => void; autoFocus?: boolean; defaultQuery?: string;
}) {
  const [q, setQ] = useState(defaultQuery);
  const [results, setResults] = useState<Results | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (autoFocus) inputRef.current?.focus(); }, [autoFocus]);

  // Debounced (300 ms) search; results appear inline below the field.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setResults(null); setState('idle'); return; }
    setState('loading');
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const data = await apiGet<Results>(`/search?q=${encodeURIComponent(term)}`, ctrl.signal);
        setResults(data);
        setState('idle');
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setState('error');
      }
    }, 300);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  const total = results ? results.projects.length + results.people.length + results.publications.length : 0;
  const term = q.trim();

  return (
    <div onKeyDown={(e) => { if (e.key === 'Escape') onClose?.(); }}>
      <label htmlFor="search-input" className="sr-only">Search projects, people and publications</label>
      <div className="relative">
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          id="search-input"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search projects, people and publications"
          autoComplete="off"
          className="h-12 w-full rounded-lg border border-line bg-white pl-11 pr-4 text-[16px] placeholder:text-faint"
        />
      </div>
      <div aria-live="polite" className="mt-4">
        {state === 'loading' && (
          <div className="space-y-2" aria-label="Loading results">
            <div className="skeleton h-5 w-2/3" /><div className="skeleton h-5 w-1/2" /><div className="skeleton h-5 w-3/5" />
          </div>
        )}
        {state === 'error' && <p className="text-danger">Search is unavailable right now. Please try again shortly.</p>}
        {state === 'idle' && term.length >= 2 && results && total === 0 && (
          <p className="text-muted">No results for “{term}”. Try a project name, a place, or a person’s name.</p>
        )}
        {state === 'idle' && results && total > 0 && (
          <div className="grid gap-6 md:grid-cols-3">
            {results.projects.length > 0 && (
              <Group title="Projects">
                {results.projects.map((p) => (
                  <li key={p._id}><Link href={`/our-work/${p.slug}/`} onClick={onNavigate} className="block py-1.5 hover:text-brand hover:underline">{p.title}{p.locationText && <span className="t-small block text-muted">{p.locationText}</span>}</Link></li>
                ))}
              </Group>
            )}
            {results.people.length > 0 && (
              <Group title="People">
                {results.people.map((p) => (
                  <li key={p._id}><Link href={`/people/${p.slug}/`} onClick={onNavigate} className="block py-1.5 hover:text-brand hover:underline">{p.name}<span className="t-small block text-muted">{p.role || TIER_LABELS[p.tier]}</span></Link></li>
                ))}
              </Group>
            )}
            {results.publications.length > 0 && (
              <Group title="Publications">
                {results.publications.map((p) => (
                  <li key={p._id}><Link href={`/knowledge-hub/${p.slug}/`} onClick={onNavigate} className="block py-1.5 hover:text-brand hover:underline">{p.title}<span className="t-small block text-muted">{PUB_TYPE_LABELS[p.type || 'unclassified']}</span></Link></li>
                ))}
              </Group>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="t-label mb-2 border-b border-line pb-2">{title}</h3>
      <ul>{children}</ul>
    </div>
  );
}

// Re-exported so pages can link tier slugs without importing utils twice
export { TIER_SLUGS };
