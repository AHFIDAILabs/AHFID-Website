import Link from 'next/link';
import { Briefcase, MapPin } from 'lucide-react';
import { Breadcrumbs, Container, EmptyState, Eyebrow, Section, Tag, HeroBand } from '@/components/ui';
import { NewsletterForm } from '@/components/Forms';
import { getJobs } from '@/lib/api';
import { formatDate, pageMeta } from '@/lib/utils';

export const metadata = pageMeta({ title: 'Careers', description: 'Open roles at AHFID.', path: '/get-involved/careers/' });

export default async function CareersPage() {
  const jobs = await getJobs();
  return (
    <>
      <HeroBand>
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Get involved', href: '/get-involved/' }, { label: 'Careers' }]} />
          <Eyebrow>Get involved</Eyebrow>
          <h1 className="t-page mt-4">Careers</h1>
          <p className="t-lead mt-4 max-w-3xl text-muted">Open roles at AHFID in Abuja, Nairobi and Ottawa.</p>
        </HeroBand>
      <Section lg>
        {jobs.length ? (
          <ul className="divide-y divide-line border-y border-line">
            {jobs.map((j) => (
              <li key={j._id}>
                <Link href={`/get-involved/careers/${j.slug}/`} className="group grid gap-2 py-6 md:grid-cols-[2fr_1fr_1fr] md:items-center md:gap-6">
                  <div><h2 className="t-sub group-hover:text-brand group-hover:underline">{j.title}</h2>{j.summary && <p className="mt-1 text-muted">{j.summary}</p>}</div>
                  <p className="flex items-center gap-1.5 text-[14px] text-muted">{j.location && <><MapPin size={14} aria-hidden="true" />{j.location}</>}</p>
                  <p className="text-[14px] text-muted">{j.type && <Tag>{j.type}</Tag>} {j.deadline && <span className="ml-2">Closes {formatDate(j.deadline)}</span>}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
            <EmptyState icon={Briefcase} title="There are no open vacancies right now">
              <p className="mb-4">New roles are posted here when they open. If you are an independent expert, see <Link href="/get-involved/consultancy-opportunities/" className="link">consultancy opportunities</Link>, or <Link href="/get-involved/general-enquiries/" className="link">write to us</Link>.</p>
            </EmptyState>
            <div className="on-dark rounded-lg bg-ink-deep p-6 text-white">
              <h2 className="t-label mb-1">Hear about new roles</h2>
              <p className="t-small mb-4 text-white/80">Join the newsletter and we will include new openings.</p>
              <NewsletterForm />
            </div>
          </div>
        )}
      </Section>
    </>
  );
}
