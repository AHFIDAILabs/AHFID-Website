import { Camera } from 'lucide-react';
import { EmptyState, PageHeader, Section } from '@/components/ui';
import { Gallery, type GalleryItem } from '@/components/Gallery';
import { getPage } from '@/lib/api';
import { clean, pageMeta } from '@/lib/utils';

export async function generateMetadata() {
  const page = await getPage('gallery');
  const c = page?.content ?? {};
  const items: GalleryItem[] = Array.isArray(c.items) ? c.items : [];
  return pageMeta({
    title: clean(c.heading) || 'Gallery',
    description: clean(c.intro) || 'Photographs from AHFID events.',
    path: '/gallery/',
    seo: page?.seo,
    image: items[0]?.src,
  });
}

export default async function GalleryPage() {
  const page = await getPage('gallery');
  const c = page?.content ?? {};
  const items: GalleryItem[] = (Array.isArray(c.items) ? c.items : []).filter((i: GalleryItem) => i?.src);

  return (
    <>
      <PageHeader
        eyebrow={clean(c.eyebrow) || 'Gallery'}
        title={clean(c.heading) || 'Gallery'}
        intro={clean(c.intro)}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Knowledge hub', href: '/knowledge-hub/' }, { label: 'Gallery' }]}
      />
      <Section lg>
        {items.length ? (
          <>
            <p className="t-small mb-6 text-muted" aria-live="polite">{items.length} photographs. Select one to enlarge it.</p>
            <Gallery items={items} />
          </>
        ) : (
          <EmptyState icon={Camera} title="Photographs are being prepared">The gallery will appear here once photographs have been published.</EmptyState>
        )}
      </Section>
    </>
  );
}
