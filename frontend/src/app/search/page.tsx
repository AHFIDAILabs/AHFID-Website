import { Suspense } from 'react';
import { PageHeader, Section } from '@/components/ui';
import { SearchPageClient } from '@/components/SearchPageClient';
import { pageMeta } from '@/lib/utils';

export const metadata = { ...pageMeta({ title: 'Search', description: 'Search AHFID projects, people and publications.', path: '/search/' }), robots: { index: false } };

export default function SearchPage() {
  return (
    <>
      <PageHeader title="Search" intro="Find projects, people and publications." crumbs={[{ label: 'Home', href: '/' }, { label: 'Search' }]} />
      <Section lg>
        <div className="max-w-4xl">
          <Suspense fallback={<div className="skeleton h-12 w-full" />}>
            <SearchPageClient />
          </Suspense>
        </div>
      </Section>
    </>
  );
}
