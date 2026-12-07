import { notFound } from 'next/navigation';
import { ResourceEditor } from '@/components/ResourceEditor';
import { RESOURCE_KEYS } from '@/lib/resources';

export const dynamicParams = false;
export function generateStaticParams() {
  return RESOURCE_KEYS.map((resource) => ({ resource }));
}

export default async function Page({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  if (!RESOURCE_KEYS.includes(resource)) notFound();
  return <ResourceEditor resource={resource} />;
}
