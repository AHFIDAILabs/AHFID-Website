'use client';

import { useSearchParams } from 'next/navigation';
import { SearchPanel } from './SearchPanel';

export function SearchPageClient() {
  const q = useSearchParams().get('q') ?? '';
  return <SearchPanel defaultQuery={q} autoFocus />;
}
