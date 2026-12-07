import type { Doc } from './types';
import type { Field, Option, Section } from './forms';
import { formatDate } from './types';

export interface Column {
  key: string;
  label: string;
  sort?: string; // API sort key (prefix with - for descending is handled by the list)
  render?: (d: Doc) => string;
  primary?: boolean;
}
export interface FilterDef { name: string; label: string; options: Option[] }

export interface ResourceConfig {
  key: string;
  label: string;
  singular: string;
  description: string;
  publishable: boolean;
  labelField: string;
  defaultSort: string;
  columns: Column[];
  filters?: FilterDef[];
  sections: Section[];
  siteRoute?: (d: Doc) => string | null;
}

const opts = (pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));

const publishing: Section = {
  title: 'Publishing',
  description: 'Status is changed with the buttons at the top of the page.',
  fields: [
    { kind: 'text', name: 'slug', label: 'URL slug', hint: 'Leave empty to generate it from the title. Changing it later changes the public link.' },
    { kind: 'boolean', name: 'isPlaceholder', label: 'Not yet confirmed by AHFID', hint: 'Tick this for sample or unverified content. It is listed on the dashboard until someone confirms it.' },
    { kind: 'object', name: 'seo', label: 'Search engine details', sub: [
      { kind: 'text', name: 'title', label: 'Page title', hint: 'Optional. Defaults to the main title.' },
      { kind: 'textarea', name: 'description', label: 'Description', rows: 2, hint: 'Optional. About 150 characters.' },
    ] },
  ],
};

const resultFields: Field[] = [
  { kind: 'text', name: 'value', label: 'Figure', required: true, placeholder: 'e.g. 35' },
  { kind: 'text', name: 'label', label: 'What it measures', required: true, placeholder: 'e.g. Facilities assessed for readiness' },
];
const titleBody: Field[] = [
  { kind: 'text', name: 'title', label: 'Title', required: true },
  { kind: 'textarea', name: 'body', label: 'Text', rows: 3 },
];

export const PUBLICATION_TYPE_OPTIONS = opts([
  ['research-publication', 'Research publication'], ['technical-report', 'Technical report'], ['policy-brief', 'Policy brief'],
  ['article', 'Article or insight'], ['news', 'News or update'], ['event', 'Event'], ['webinar', 'Webinar'],
  ['resource', 'Resource'], ['unclassified', 'Unclassified'],
]);
export const TIER_OPTIONS = opts([
  ['board', 'Board and governance'], ['executive', 'Executive leadership'], ['technical', 'Technical experts'],
  ['research', 'Research and innovation team'], ['associate', 'Associates and consultants'], ['advisory', 'Advisory network'],
]);
const CATEGORY_OPTIONS = opts([
  ['ai', 'AI'], ['project-management', 'Project management'], ['performance', 'Performance and leadership'],
  ['accelerator', 'Accelerator'], ['fellowship', 'Fellowship'], ['summit', 'Summit or convening'], ['network', 'Network'],
]);
const SECTION_OPTIONS = opts([['capacity-building', 'Capacity building (What we do)'], ['knowledge-hub', 'Knowledge hub']]);
const PARTNER_KINDS = opts([['client', 'Client'], ['funder', 'Funder'], ['programme', 'Programme or research partner'], ['ecosystem', 'Ecosystem or network']]);
const TOOL_STAGES = opts([
  ['in-use', 'In use'], ['testing', 'In testing'], ['mvp', 'MVP'], ['prototype', 'Prototype'], ['proof-of-concept', 'Proof of concept'],
]);
const JOB_TYPES = opts([['full-time', 'Full-time'], ['part-time', 'Part-time'], ['contract', 'Contract'], ['consultancy', 'Consultancy'], ['internship', 'Internship'], ['volunteer', 'Volunteer']]);
const typeLabel = (options: Option[]) => (d: Doc, k: string) => options.find((o) => o.value === d[k])?.label || d[k] || '';

export const RESOURCES: Record<string, ResourceConfig> = {
  projects: {
    key: 'projects', label: 'Projects', singular: 'project', publishable: true, labelField: 'title', defaultSort: '-updatedAt',
    description: 'Case studies and assignments shown under Our work. Everything else links back to a project.',
    columns: [
      { key: 'title', label: 'Title', sort: 'title', primary: true },
      { key: 'client', label: 'Client', sort: 'client' },
      { key: 'periodLabel', label: 'Period' },
      { key: 'heroImage', label: 'Photos', render: (d) => (d.heroImage?.url ? `Main${Array.isArray(d.gallery) && d.gallery.length ? ` + ${d.gallery.length}` : ''}` : 'None') },
    ],
    filters: [
      { name: 'featured', label: 'Featured', options: opts([['true', 'Featured only'], ['false', 'Not featured']]) },
      { name: 'caseStudy', label: 'Case study', options: opts([['true', 'Case studies only'], ['false', 'Not case studies']]) },
    ],
    siteRoute: (d) => (d.slug ? `/our-work/${d.slug}` : null),
    sections: [
      { title: 'Photos', description: 'Real project photography only. Without a main photo the site shows a plain brand panel instead. Changes to a published project reach the public site on the next site rebuild.', fields: [
        { kind: 'image', name: 'heroImage', label: 'Main photo', cropPreview: true, hint: 'Used on the home page, the project list and the top of the project page. At least 1200 pixels wide works best.' },
        { kind: 'images', name: 'gallery', label: 'More photos', max: 12, hint: 'Shown as a gallery on the project page; visitors can open each one full size.' },
      ] },
      { title: 'Overview', fields: [
        { kind: 'text', name: 'title', label: 'Title', required: true },
        { kind: 'textarea', name: 'summary', label: 'Summary', rows: 3, hint: 'Shown on project cards.' },
        { kind: 'text', name: 'client', label: 'Client or partner' },
        { kind: 'text', name: 'funder', label: 'Funder' },
        { kind: 'tags', name: 'partners', label: 'Other partners' },
        { kind: 'ref', name: 'capability', label: 'Capability', resource: 'capabilities' },
        { kind: 'refs', name: 'thematicAreas', label: 'Thematic areas', resource: 'terms', params: { kind: 'thematic' } },
        { kind: 'refs', name: 'geographies', label: 'Geography', resource: 'terms', params: { kind: 'geography' } },
        { kind: 'text', name: 'locationText', label: 'Location as written', placeholder: 'e.g. Kano, Jigawa and Bauchi States' },
        { kind: 'text', name: 'periodLabel', label: 'Period as written', placeholder: 'e.g. June to December 2026' },
        { kind: 'number', name: 'startYear', label: 'Start year' },
        { kind: 'number', name: 'endYear', label: 'End year' },
        { kind: 'boolean', name: 'ongoing', label: 'Ongoing' },
        { kind: 'tags', name: 'services', label: 'Services provided' },
        { kind: 'boolean', name: 'featured', label: 'Featured on the home page' },
        { kind: 'boolean', name: 'caseStudy', label: 'Show as a case study' },
      ] },
      { title: 'Project detail', fields: [
        { kind: 'textarea', name: 'overview', label: 'Overview', rows: 5 },
        { kind: 'textarea', name: 'challenge', label: 'Background and challenge', rows: 4 },
        { kind: 'textlist', name: 'objectives', label: 'Objectives' },
        { kind: 'textarea', name: 'role', label: "AHFID's role", rows: 3 },
        { kind: 'textarea', name: 'methodology', label: 'Methodology', rows: 4 },
        { kind: 'textlist', name: 'activities', label: 'Activities' },
        { kind: 'textlist', name: 'deliverables', label: 'What we delivered' },
        { kind: 'group', name: 'results', label: 'Results', sub: resultFields, addLabel: 'Add a result', itemName: 'Result', hint: 'Only verified figures.' },
        { kind: 'textarea', name: 'lessons', label: 'Lessons learned', rows: 4 },
        { kind: 'textarea', name: 'usage', label: 'How the evidence is used', rows: 3 },
      ] },
      { title: 'Related content', fields: [
        { kind: 'refs', name: 'publications', label: 'Related publications', resource: 'publications' },
        { kind: 'refs', name: 'people', label: 'Related people', resource: 'people' },
        { kind: 'refs', name: 'relatedProjects', label: 'Related projects', resource: 'projects' },
      ] },
      publishing,
    ],
  },
  capabilities: {
    key: 'capabilities', label: 'Capabilities', singular: 'capability', publishable: true, labelField: 'title', defaultSort: 'order',
    description: 'The six What we do pages. Each one uses the same page template.',
    columns: [
      { key: 'title', label: 'Title', sort: 'title', primary: true },
      { key: 'order', label: 'Order', sort: 'order' },
    ],
    siteRoute: (d) => (d.slug ? `/what-we-do/${d.slug}` : null),
    sections: [
      { title: 'Overview', fields: [
        { kind: 'text', name: 'title', label: 'Title', required: true },
        { kind: 'number', name: 'order', label: 'Display order', hint: 'Lower numbers appear first.' },
        { kind: 'text', name: 'icon', label: 'Icon name', hint: 'The icon the site uses for this capability.' },
        { kind: 'textarea', name: 'summary', label: 'One-line summary', rows: 2 },
        { kind: 'textarea', name: 'intro', label: 'Introduction', rows: 5 },
        { kind: 'image', name: 'heroImage', label: 'Hero image' },
      ] },
      { title: 'Page sections', fields: [
        { kind: 'group', name: 'challenges', label: 'Challenges addressed', sub: titleBody, addLabel: 'Add a challenge', itemName: 'Challenge' },
        { kind: 'textlist', name: 'competencies', label: 'Technical competencies', rows: 1 },
        { kind: 'group', name: 'methodology', label: 'Methodology steps', sub: titleBody, addLabel: 'Add a step', itemName: 'Step' },
        { kind: 'group', name: 'evidence', label: 'Evidence and outcomes', sub: resultFields, addLabel: 'Add a figure', itemName: 'Figure', hint: 'Only verified figures.' },
        { kind: 'text', name: 'ctaTitle', label: 'Call to action heading' },
        { kind: 'textarea', name: 'ctaText', label: 'Call to action text', rows: 2 },
        { kind: 'refs', name: 'relatedCapabilities', label: 'Related capabilities', resource: 'capabilities' },
      ] },
      publishing,
    ],
  },
  publications: {
    key: 'publications', label: 'Publications', singular: 'publication', publishable: true, labelField: 'title', defaultSort: '-updatedAt',
    description: 'Research, reports, briefs, articles, news, events and webinars in the Knowledge hub.',
    columns: [
      { key: 'title', label: 'Title', sort: 'title', primary: true },
      { key: 'type', label: 'Type', sort: 'type', render: (d) => typeLabel(PUBLICATION_TYPE_OPTIONS)(d, 'type') },
      { key: 'date', label: 'Date', sort: 'date', render: (d) => formatDate(d.date) },
    ],
    filters: [
      { name: 'type', label: 'Type', options: PUBLICATION_TYPE_OPTIONS },
      { name: 'featured', label: 'Featured', options: opts([['true', 'Featured only']]) },
    ],
    siteRoute: (d) => (d.slug ? `/knowledge-hub/${d.slug}` : null),
    sections: [
      { title: 'Overview', fields: [
        { kind: 'text', name: 'title', label: 'Title', required: true },
        { kind: 'select', name: 'type', label: 'Type', required: true, options: PUBLICATION_TYPE_OPTIONS },
        { kind: 'date', name: 'date', label: 'Publication date' },
        { kind: 'tags', name: 'authors', label: 'Authors as written' },
        { kind: 'refs', name: 'authorPeople', label: 'Authors on the People pages', resource: 'people' },
        { kind: 'textarea', name: 'summary', label: 'Summary', rows: 3 },
        { kind: 'tags', name: 'tags', label: 'Topics' },
        { kind: 'boolean', name: 'featured', label: 'Featured' },
      ] },
      { title: 'Content and files', fields: [
        { kind: 'textarea', name: 'body', label: 'Body or executive summary', rows: 14, hint: 'Separate paragraphs with a blank line.' },
        { kind: 'image', name: 'coverImage', label: 'Cover image' },
        { kind: 'file', name: 'file', label: 'Downloadable file', hint: 'PDF or image. Leave empty if the document is not public.' },
        { kind: 'url', name: 'externalUrl', label: 'External link', hint: 'For work published elsewhere, for example a journal.' },
      ] },
      { title: 'Event details', description: 'Shown for events and webinars.', when: (v) => v.type === 'event' || v.type === 'webinar', fields: [
        { kind: 'object', name: 'event', label: 'Event', sub: [
          { kind: 'datetime', name: 'startsAt', label: 'Starts' },
          { kind: 'datetime', name: 'endsAt', label: 'Ends' },
          { kind: 'text', name: 'location', label: 'Location or platform' },
          { kind: 'url', name: 'registrationUrl', label: 'Registration link' },
        ] },
      ] },
      { title: 'Related content', fields: [
        { kind: 'refs', name: 'projects', label: 'Related projects', resource: 'projects' },
        { kind: 'refs', name: 'relatedPublications', label: 'Related publications', resource: 'publications' },
      ] },
      publishing,
    ],
  },
  people: {
    key: 'people', label: 'People', singular: 'person', publishable: true, labelField: 'name', defaultSort: 'order',
    description: 'Board, leadership, experts and associates.',
    columns: [
      { key: 'name', label: 'Name', sort: 'name', primary: true },
      { key: 'role', label: 'Role' },
      { key: 'tier', label: 'Group', sort: 'tier', render: (d) => typeLabel(TIER_OPTIONS)(d, 'tier') },
    ],
    filters: [{ name: 'tier', label: 'Group', options: TIER_OPTIONS }],
    siteRoute: (d) => (d.slug ? `/people/${d.slug}` : null),
    sections: [
      { title: 'Profile', fields: [
        { kind: 'text', name: 'name', label: 'Full name', required: true },
        { kind: 'select', name: 'tier', label: 'Group', required: true, options: TIER_OPTIONS },
        { kind: 'text', name: 'role', label: 'Role or title' },
        { kind: 'number', name: 'order', label: 'Display order', hint: 'Lower numbers appear first within a group.' },
        { kind: 'textarea', name: 'bio', label: 'Biography', rows: 6 },
        { kind: 'tags', name: 'expertise', label: 'Expertise' },
        { kind: 'tags', name: 'qualifications', label: 'Qualifications' },
        { kind: 'image', name: 'portrait', label: 'Portrait', hint: 'Square crop works best.' },
        { kind: 'email', name: 'email', label: 'Email' },
        { kind: 'url', name: 'linkedin', label: 'LinkedIn link' },
      ] },
      { title: 'Related content', fields: [
        { kind: 'refs', name: 'projects', label: 'Projects', resource: 'projects' },
        { kind: 'refs', name: 'publications', label: 'Publications', resource: 'publications' },
      ] },
      publishing,
    ],
  },
  programmes: {
    key: 'programmes', label: 'Programmes', singular: 'programme', publishable: true, labelField: 'title', defaultSort: 'order',
    description: 'Training programmes, the accelerator, the fellowship, the summit and networks.',
    columns: [
      { key: 'title', label: 'Title', sort: 'title', primary: true },
      { key: 'category', label: 'Category', sort: 'category', render: (d) => typeLabel(CATEGORY_OPTIONS)(d, 'category') },
      { key: 'section', label: 'Shown under', sort: 'section', render: (d) => typeLabel(SECTION_OPTIONS)(d, 'section') },
    ],
    filters: [
      { name: 'category', label: 'Category', options: CATEGORY_OPTIONS },
      { name: 'section', label: 'Shown under', options: SECTION_OPTIONS },
    ],
    sections: [
      { title: 'Overview', fields: [
        { kind: 'text', name: 'title', label: 'Title', required: true },
        { kind: 'select', name: 'category', label: 'Category', required: true, options: CATEGORY_OPTIONS },
        { kind: 'select', name: 'section', label: 'Shown under', options: SECTION_OPTIONS, hint: 'Capacity building appears under What we do. Knowledge hub appears in the Knowledge hub.' },
        { kind: 'text', name: 'brand', label: 'Initiative', placeholder: 'e.g. AI4SID' },
        { kind: 'textarea', name: 'summary', label: 'Summary', rows: 3 },
        { kind: 'text', name: 'audience', label: 'Who it is for' },
        { kind: 'text', name: 'format', label: 'Format' },
        { kind: 'text', name: 'dateLabel', label: 'Date as written', placeholder: 'e.g. 19 and 20 October 2026, Abuja' },
        { kind: 'textlist', name: 'topics', label: 'Topics covered', rows: 1 },
        { kind: 'tags', name: 'delivered', label: 'Delivered for' },
        { kind: 'group', name: 'stats', label: 'Results', sub: resultFields, addLabel: 'Add a result', itemName: 'Result', hint: 'Only verified figures.' },
        { kind: 'textarea', name: 'body', label: 'Further detail', rows: 6 },
        { kind: 'image', name: 'coverImage', label: 'Cover image' },
        { kind: 'url', name: 'externalUrl', label: 'External link' },
        { kind: 'ref', name: 'capability', label: 'Capability', resource: 'capabilities' },
        { kind: 'number', name: 'order', label: 'Display order' },
        { kind: 'boolean', name: 'featured', label: 'Featured' },
      ] },
      publishing,
    ],
  },
  tools: {
    key: 'tools', label: 'Tools', singular: 'tool', publishable: true, labelField: 'name', defaultSort: 'order',
    description: 'AI4SID tools and dashboards. Leave the stage empty when AHFID has not stated one.',
    columns: [
      { key: 'name', label: 'Name', sort: 'name', primary: true },
      { key: 'category', label: 'Category', sort: 'category' },
      { key: 'stage', label: 'Stage', sort: 'stage', render: (d) => typeLabel(TOOL_STAGES)(d, 'stage') },
    ],
    filters: [
      { name: 'stage', label: 'Stage', options: TOOL_STAGES },
      { name: 'featured', label: 'Featured', options: opts([['true', 'Featured only']]) },
    ],
    sections: [
      { title: 'Tool', fields: [
        { kind: 'text', name: 'name', label: 'Name', required: true },
        { kind: 'select', name: 'stage', label: 'Stage', options: TOOL_STAGES, allowEmpty: true, hint: 'Choose None if the source does not state a stage.' },
        { kind: 'text', name: 'category', label: 'Category', placeholder: 'e.g. AI tool, Dashboard, Platform' },
        { kind: 'textarea', name: 'summary', label: 'Summary', rows: 4 },
        { kind: 'textlist', name: 'howItWorks', label: 'How it works', rows: 1, addLabel: 'Add a step', hint: 'One short step per box, in order.' },
        { kind: 'group', name: 'stats', label: 'Figures', sub: resultFields, addLabel: 'Add a figure', itemName: 'Figure', hint: 'Only verified figures.' },
        { kind: 'image', name: 'coverImage', label: 'Cover image', hint: 'A real screenshot or photo. Leave empty to show the brand fallback.' },
        { kind: 'url', name: 'externalUrl', label: 'External link' },
        { kind: 'ref', name: 'capability', label: 'Capability', resource: 'capabilities' },
        { kind: 'number', name: 'order', label: 'Display order', hint: 'Lower numbers appear first.' },
        { kind: 'boolean', name: 'featured', label: 'Featured' },
      ] },
      publishing,
    ],
  },
  partners: {
    key: 'partners', label: 'Partners', singular: 'partner', publishable: true, labelField: 'name', defaultSort: 'order',
    description: 'Clients, funders and partners shown on the site. Confirm each relationship is current before publishing.',
    columns: [
      { key: 'name', label: 'Name', sort: 'name', primary: true },
      { key: 'kind', label: 'Type', sort: 'kind', render: (d) => typeLabel(PARTNER_KINDS)(d, 'kind') },
      { key: 'logo', label: 'Logo', render: (d) => (d.logo?.url ? 'Yes' : 'No') },
    ],
    filters: [{ name: 'kind', label: 'Type', options: PARTNER_KINDS }],
    sections: [
      { title: 'Partner', fields: [
        { kind: 'text', name: 'name', label: 'Name', required: true },
        { kind: 'select', name: 'kind', label: 'Type', required: true, options: PARTNER_KINDS },
        { kind: 'image', name: 'logo', label: 'Logo' },
        { kind: 'url', name: 'url', label: 'Website' },
        { kind: 'textarea', name: 'description', label: 'Description', rows: 3 },
        { kind: 'number', name: 'order', label: 'Display order' },
      ] },
      publishing,
    ],
  },
  testimonials: {
    key: 'testimonials', label: 'Testimonials', singular: 'testimonial', publishable: true, labelField: 'author', defaultSort: 'order',
    description: 'Quotes from clients and partners. Only publish quotes you can attribute to a real person.',
    columns: [
      { key: 'author', label: 'Author', sort: 'author', primary: true },
      { key: 'role', label: 'Role' },
      { key: 'organisation', label: 'Organisation' },
    ],
    sections: [
      { title: 'Testimonial', fields: [
        { kind: 'textarea', name: 'quote', label: 'Quote', required: true, rows: 5 },
        { kind: 'text', name: 'author', label: 'Name', required: true },
        { kind: 'text', name: 'role', label: 'Role' },
        { kind: 'text', name: 'organisation', label: 'Organisation' },
        { kind: 'image', name: 'portrait', label: 'Photo' },
        { kind: 'number', name: 'order', label: 'Display order' },
      ] },
      publishing,
    ],
  },
  jobs: {
    key: 'jobs', label: 'Careers', singular: 'vacancy', publishable: true, labelField: 'title', defaultSort: '-createdAt',
    description: 'Open vacancies and consultancy opportunities. With none published, the site shows the empty-state message.',
    columns: [
      { key: 'title', label: 'Title', sort: 'title', primary: true },
      { key: 'type', label: 'Type', sort: 'type', render: (d) => typeLabel(JOB_TYPES)(d, 'type') },
      { key: 'deadline', label: 'Deadline', sort: 'deadline', render: (d) => formatDate(d.deadline) },
    ],
    filters: [{ name: 'type', label: 'Type', options: JOB_TYPES }],
    sections: [
      { title: 'Vacancy', fields: [
        { kind: 'text', name: 'title', label: 'Title', required: true },
        { kind: 'select', name: 'type', label: 'Type', options: JOB_TYPES },
        { kind: 'text', name: 'location', label: 'Location' },
        { kind: 'textarea', name: 'summary', label: 'Summary', rows: 3 },
        { kind: 'textarea', name: 'description', label: 'Description', rows: 10 },
        { kind: 'textlist', name: 'requirements', label: 'Requirements', rows: 1 },
        { kind: 'date', name: 'deadline', label: 'Application deadline' },
        { kind: 'email', name: 'applyEmail', label: 'Apply by email' },
        { kind: 'url', name: 'applyUrl', label: 'Apply by link' },
      ] },
      publishing,
    ],
  },
  terms: {
    key: 'terms', label: 'Taxonomy', singular: 'term', publishable: false, labelField: 'name', defaultSort: 'name',
    description: 'Thematic areas and geographies used to filter projects.',
    columns: [
      { key: 'name', label: 'Name', sort: 'name', primary: true },
      { key: 'kind', label: 'Kind', sort: 'kind', render: (d) => (d.kind === 'thematic' ? 'Thematic area' : 'Geography') },
      { key: 'level', label: 'Level' },
    ],
    filters: [{ name: 'kind', label: 'Kind', options: opts([['thematic', 'Thematic area'], ['geography', 'Geography']]) }],
    sections: [
      { title: 'Term', fields: [
        { kind: 'select', name: 'kind', label: 'Kind', required: true, options: opts([['thematic', 'Thematic area'], ['geography', 'Geography']]) },
        { kind: 'text', name: 'name', label: 'Name', required: true },
        { kind: 'text', name: 'slug', label: 'URL slug', hint: 'Leave empty to generate it from the name.' },
        { kind: 'text', name: 'level', label: 'Level', hint: 'For geographies: state, region or national.' },
        { kind: 'textarea', name: 'description', label: 'Description', rows: 2 },
      ] },
    ],
  },
  pages: {
    key: 'pages', label: 'Pages', singular: 'page', publishable: true, labelField: 'title', defaultSort: 'slug',
    description: 'Editable copy for the home page, About, Our approach and the legal pages.',
    columns: [
      { key: 'title', label: 'Title', sort: 'title', primary: true },
      { key: 'slug', label: 'Slug', sort: 'slug' },
    ],
    sections: [], // pages use a dedicated editor
    siteRoute: (d) => ({ home: '/', about: '/who-we-are', 'our-approach': '/who-we-are/our-approach' } as Record<string, string>)[d.slug] ?? null,
  },
};

export const RESOURCE_KEYS = Object.keys(RESOURCES);
export const allFields = (cfg: ResourceConfig): Field[] => cfg.sections.flatMap((s) => s.fields);
