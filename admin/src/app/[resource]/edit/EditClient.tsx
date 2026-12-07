'use client';

import { useSearchParams } from 'next/navigation';
import { ResourceEditor } from '@/components/ResourceEditor';
import { EmptyState } from '@/components/ui/ui';

export function EditClient({ resource }: { resource: string }) {
  const id = useSearchParams().get('id');
  if (!id) return <EmptyState title="No record selected">Open a record from the list to edit it.</EmptyState>;
  return <ResourceEditor resource={resource} id={id} />;
}
