import { notFound } from 'next/navigation';
import { FormPage } from '@/components/FormPage';
import { getPage, getSettings } from '@/lib/api';
import { GET_INVOLVED } from '@/lib/content';
import { pageMeta } from '@/lib/utils';

export const dynamicParams = false;

export function generateStaticParams() {
  return GET_INVOLVED.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const def = GET_INVOLVED.find((g) => g.slug === slug);
  if (!def) return {};
  return pageMeta({ title: def.title, description: def.lead, path: `/get-involved/${slug}/` });
}

export default async function GetInvolvedSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const def = GET_INVOLVED.find((g) => g.slug === slug);
  if (!def) notFound();
  const [settings, page] = await Promise.all([getSettings(), getPage(slug)]);
  return <FormPage def={def} settings={settings} page={page} />;
}
