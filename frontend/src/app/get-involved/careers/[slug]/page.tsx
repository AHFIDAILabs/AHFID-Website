import { notFound } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { BulletList, Breadcrumbs, Container, RichText, Section, Tag, HeroBand } from '@/components/ui';
import { EnquiryForm } from '@/components/Forms';
import { getJob, getJobs } from '@/lib/api';
import { formatDate, orNone, pageMeta } from '@/lib/utils';

export const dynamicParams = false;

export async function generateStaticParams() {
  const jobs = await getJobs();
  // A placeholder keeps the static export valid when there are no open roles; it renders a 404.
  return orNone(jobs.filter((j) => j.slug).map((j) => ({ slug: j.slug as string })));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const j = await getJob(slug);
  if (!j) return {};
  return pageMeta({ title: j.title, description: j.summary, path: `/get-involved/careers/${slug}/`, seo: j.seo });
}

export default async function JobPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) notFound();
  return (
    <article>
      <HeroBand>
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Get involved', href: '/get-involved/' }, { label: 'Careers', href: '/get-involved/careers/' }, { label: job.title }]} />
          <div className="mb-3 flex flex-wrap items-center gap-3">{job.type && <Tag tone="brand">{job.type}</Tag>}{job.location && <span className="t-small inline-flex items-center gap-1 text-muted"><MapPin size={14} aria-hidden="true" />{job.location}</span>}{job.deadline && <span className="t-small text-muted">Closes {formatDate(job.deadline)}</span>}</div>
          <h1 className="t-page max-w-3xl">{job.title}</h1>
        </HeroBand>
      <Section lg>
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div>
            {job.description && <RichText text={job.description} className="text-[17px]" />}
            {(job.requirements ?? []).length > 0 && <div className="mt-8"><h2 className="t-section mb-3">Requirements</h2><BulletList items={job.requirements} /></div>}
            {(job.applyUrl || job.applyEmail) && (
              <p className="mt-8">{job.applyUrl ? <a href={job.applyUrl} className="btn btn-primary" target="_blank" rel="noopener noreferrer">Apply for this role</a> : <a href={`mailto:${job.applyEmail}`} className="btn btn-primary">Apply by email</a>}</p>
            )}
          </div>
          <div>
            <h2 className="t-section mb-4">Ask about this role</h2>
            <EnquiryForm type="careers" reference={job.title} messageLabel="Your message" submitLabel="Send" />
          </div>
        </div>
      </Section>
    </article>
  );
}
