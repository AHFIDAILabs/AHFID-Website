import { FileClock } from 'lucide-react';
import { EmptyState, PageHeader, Section } from '@/components/ui';
import { getPage } from '@/lib/api';
import { cleanList, pageMeta } from '@/lib/utils';

export async function legalMetadata(slug: string, title: string) {
  return { ...pageMeta({ title, description: `${title} for the AHFID website.`, path: `/${slug}/` }) };
}

/** Renders a CMS page. A draft or missing page shows a "being prepared" notice instead of a 404. */
export async function LegalPage({ slug, title }: { slug: string; title: string }) {
  const page = await getPage(slug);
  const body = cleanList(page?.content?.body);
  return (
    <>
      <PageHeader title={title} crumbs={[{ label: 'Home', href: '/' }, { label: title }]} />
      <Section lg>
        {body.length ? (
          <div className="prose-ahfid text-[17px]">{body.map((p, i) => <p key={i}>{p}</p>)}</div>
        ) : (
          <EmptyState icon={FileClock} title="This page is being prepared">
            The {title.toLowerCase()} will be published here. For questions in the meantime, write to <a className="link" href="mailto:info@ahfid.org">info@ahfid.org</a>.
          </EmptyState>
        )}
      </Section>
    </>
  );
}
