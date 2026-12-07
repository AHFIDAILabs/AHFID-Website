import { Suspense } from 'react';
import { PageHeader, Section } from '@/components/ui';
import { ProjectBrowser } from '@/components/Browser';
import { getProjects, getTerms } from '@/lib/api';
import { pageMeta } from '@/lib/utils';

export const metadata = pageMeta({
  title: 'Our work',
  description: 'Selected assignments in research, data quality, evaluation, programme management and digital solutions, 2019 to 2026.',
  path: '/our-work/',
});

export default async function OurWorkPage() {
  const [projects, terms] = await Promise.all([getProjects(), getTerms()]);
  return (
    <>
      <PageHeader
        eyebrow="Our work"
        title="Projects and case studies"
        intro="Selected assignments in research, data quality, evaluation, institutional strengthening and digital solutions, 2019 to 2026."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Our work' }]}
      />
      <Section lg>
        <Suspense fallback={<div className="grid gap-6 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-64" />)}</div>}>
          <ProjectBrowser projects={projects} terms={terms} />
        </Suspense>
      </Section>
    </>
  );
}
