/**
 * Fallback copy for the Get Involved pages. Taken from AHFID's Capability Portfolio ("Let's work together")
 * and the Content Audit's differentiation of Partner vs Collaborate. If a CMS page with the same slug
 * exists (`pages/partner-with-us` etc.), its `content` overrides these values.
 */
export const AUDIENCES: { who: string; help: string }[] = [
  { who: 'Government ministries and agencies', help: 'Assessments and diagnostics; MEL systems and dashboards; AI readiness and governance support; training for public servants.' },
  { who: 'Development partners and donors', help: 'Evaluations; third party monitoring; data quality assessments; evidence products; implementation support.' },
  { who: 'Private sector and CSR', help: 'Management of social impact programmes; institutional set up; impact measurement.' },
  { who: 'Technology and academic partners', help: 'Co-development and validation of AI tools; joint research; fellowship and accelerator partnership.' },
  { who: 'Foundations and impact investors', help: 'Support to validate and scale AI4SID tools and AHFID programmes.' },
];

export interface GetInvolvedPage { slug: string; title: string; kicker: string; lead: string; formType: 'general' | 'partner' | 'collaborate' | 'consultancy' | 'careers'; messageLabel: string }

export const GET_INVOLVED: GetInvolvedPage[] = [
  {
    slug: 'partner-with-us', title: 'Partner with us', kicker: 'Institutional and funding relationships', formType: 'partner',
    lead: 'We work with governments, development partners, companies and foundations. Tell us what your organisation is trying to achieve and where we might help.',
    messageLabel: 'What would you like to discuss?',
  },
  {
    slug: 'collaborate-with-us', title: 'Collaborate with us', kicker: 'Research and technical collaboration', formType: 'collaborate',
    lead: 'We collaborate on research, evaluation methods, and the design and validation of tools, including AI tools built through AI4SID. This is for joint work between technical teams, separate from funding or service relationships.',
    messageLabel: 'Describe the collaboration you have in mind',
  },
  {
    slug: 'consultancy-opportunities', title: 'Consultancy opportunities', kicker: 'For individual experts', formType: 'consultancy',
    lead: 'AHFID engages associate experts project by project. If your expertise fits our areas of work, tell us about your background and the kind of assignments you take on.',
    messageLabel: 'Your background and areas of expertise',
  },
  {
    slug: 'general-enquiries', title: 'General enquiries', kicker: 'Contact', formType: 'general',
    lead: 'Questions, feedback or something we have not covered. Our team will reply by email.',
    messageLabel: 'How can we help?',
  },
];
