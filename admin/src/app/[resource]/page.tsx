import { notFound } from 'next/navigation';
import { ResourceList } from '@/components/ResourceList';
import { RESOURCE_KEYS } from '@/lib/resources';

export const dynamicParams = false;
export function generateStaticParams() {
  return RESOURCE_KEYS.map((resource) => ({ resource }));
}

export default async function Page({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  if (!RESOURCE_KEYS.includes(resource)) notFound();
  return <ResourceList resource={resource} />;
}
