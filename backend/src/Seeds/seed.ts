/**
 * Seeds real AHFID content taken from the files supplied by AHFID:
 *   Capability Portfolio, Company Profile (Plan Intl), Training Portfolio, AI Capability deck,
 *   and the mission / core values banner.
 *
 * Rules:
 *  - Nothing is invented. Anything the sources leave blank stays blank (or is bracketed).
 *  - A collection is only seeded if it is empty, so re-running never overwrites admin edits.
 *  - `npm run seed -- --reset` wipes the CONTENT collections first (never users or enquiries).
 */
import type { Model } from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../Configs/db';
import { ensureBootstrapAdmin } from './bootstrap';
import { slugify } from '../Utils/helpers';
import { Capability, Job, Page, Partner, Person, Programme, Project, Publication, Settings, Term, Testimonial, Tool } from '../Models';
import assets from './assets.json';
import summitPicks from './summit-picks.json';

const A = assets as Record<string, { url: string; publicId: string; width: number; height: number }>;
type Pick = { key: string; role: string; alt: string; session: string; source: string };
const picks = summitPicks as Pick[];
const photo = (p: Pick) => ({ src: A[p.key].url, alt: p.alt, caption: p.session });
/** Photos from AHFID's AI in Health Summit 2026 albums, chosen from many different sessions. */
const heroPicks = picks.filter((p) => p.role === 'hero');
const featurePick = picks.find((p) => p.role === 'feature');
const homeGalleryPicks = picks.filter((p) => p.role === 'gallery');
const img = (key: string, alt: string) => ({ url: A[key].url, publicId: A[key].publicId, width: A[key].width, height: A[key].height, alt });

const PUBLISHED = { status: 'published' as const, publishedAt: new Date() };
const DRAFT = { status: 'draft' as const };
const reset = process.argv.includes('--reset');

async function seedIfEmpty<T>(label: string, model: Model<any>, build: () => Promise<T[]> | T[]) {
  if (!reset && (await model.estimatedDocumentCount()) > 0) {
    console.log(`[seed] ${label}: already has data, skipped`);
    return;
  }
  await model.deleteMany({});
  const docs = await build();
  if (docs.length) await model.insertMany(docs as never[]);
  console.log(`[seed] ${label}: ${docs.length}`);
}

export async function runSeed() {
  await ensureBootstrapAdmin();

  // ---------- Settings ----------
  if (reset || !(await Settings.exists({ key: 'site' }))) {
    await Settings.deleteMany({});
    await Settings.create({
      key: 'site',
      siteName: 'Africa Hub for Innovation & Development',
      tagline: 'Value :: Impact :: Possibilities',
      logo: img('logos/ahfid-logo', 'Africa Hub for Innovation & Development'),
      logoWhite: img('logos/ahfid-white', 'Africa Hub for Innovation & Development'),
      email: 'info@ahfid.org',
      businessEmail: 'business@ahfid.org',
      phones: ['+234 803 401 1043', '+234 706 171 8721'],
      website: 'https://www.ahfid.org',
      offices: [
        {
          city: 'Abuja', country: 'Nigeria', headquarters: true,
          // NOTE: sources disagree on the district ("Kaura" vs "Gudu") — confirm in the admin.
          address: '6th Floor, The Meeting Point, No. 3 Prof Yemi Akinseye-George Street, off Oladipo Diya Street, Abuja',
        },
        { city: 'Nairobi', country: 'Kenya', headquarters: false },
        { city: 'Ottawa', country: 'Canada', address: '164 Mattingly Way, Manotick, Ottawa K4M 0C5, Ontario', headquarters: false },
      ],
      social: {},
      // Only `verified` stats ever appear on the public site.
      stats: [
        { value: 'Since 2020', label: 'Incorporated (formerly Research Hub Africa)', verified: true },
        { value: '14 + FCT', label: 'States where we have delivered assignments', verified: true },
        { value: '285', label: 'Professionals trained in applied AI in 2026', verified: true },
        { value: '1,500+', label: 'Members of the Development Sector Professionals Network', verified: true },
        { value: '100+', label: 'Projects (UNVERIFIED — shown in the mockup, no source document)', verified: false },
      ],
      // Mission and core values are transcribed from AHFID's printed banner.
      mission:
        'Our mission is to empower development sector industry players and allied organizations with bespoke solutions that encompass thought leadership, advanced program monitoring, operational research, and implementation support.',
      vision: '[Vision statement — to be confirmed by AHFID]',
      coreValues: [
        { title: 'Collaboration', body: 'We believe in the power of partnership and teamwork, working closely with clients, communities, and stakeholders to co-create solutions that address their unique challenges.' },
        { title: 'Innovation', body: 'At our core, we are driven by a passion for innovation and creativity, constantly seeking out new and effective ways to drive development and social change.' },
        { title: 'Inclusivity', body: 'Recognizing the diversity of the African continent, we are committed to inclusivity, ensuring that our solutions are accessible and beneficial to all members of society.' },
        { title: 'Excellence', body: 'We are committed to excellence in all we do, from the delivery of cutting-edge strategies and solutions to our approach to project management and implementation support.' },
        { title: 'Integrity', body: 'We conduct our work with the highest levels of integrity and ethics, ensuring transparency, accountability, and trust in every interaction.' },
      ],
    });
    console.log('[seed] settings: 1');
  }

  // ---------- Taxonomy ----------
  const thematic = ['Health', 'Gender and GBV', 'Education', "Women's economic empowerment", 'Governance and public sector',
    'Children and social protection', 'Corporate social impact', 'Digital and AI'];
  const states = ['Abia', 'Bauchi', 'Edo', 'Gombe', 'Jigawa', 'Kaduna', 'Kano', 'Kebbi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Taraba'];
  await seedIfEmpty('terms', Term, () => [
    ...thematic.map((name) => ({ kind: 'thematic', name, slug: slugify(name) })),
    ...states.map((name) => ({ kind: 'geography', level: 'state', name: `${name} State`, slug: slugify(name) })),
    { kind: 'geography', level: 'state', name: 'Federal Capital Territory', slug: 'fct' },
    { kind: 'geography', level: 'national', name: 'National', slug: 'national' },
    { kind: 'geography', level: 'region', name: 'Multi-state', slug: 'multi-state' },
  ]);
  const term = async (kind: 'thematic' | 'geography', slug: string) => (await Term.findOne({ kind, slug }))?._id;

  // ---------- Capabilities (the six What We Do pages) ----------
  const how = [
    { title: 'Understand', body: "We start with the partner's question, their data and the people involved." },
    { title: 'Design', body: 'Methods, tools, sampling and ethics are agreed with the partner before fieldwork.' },
    { title: 'Deliver', body: 'Trained field teams collect data electronically, with real time quality checks.' },
    { title: 'Advise', body: 'Findings are validated with stakeholders and turned into practical recommendations.' },
    { title: 'Sustain', body: 'We hand over tools, train staff and follow up so the results last.' },
  ];
  await seedIfEmpty('capabilities', Capability, () => [
    {
      title: 'Implementation & Programme Management', order: 1, icon: 'workflow',
      summary: 'Managing social impact and development programmes from needs assessment through design and delivery.',
      intro: "AHFID manages programmes on behalf of partners, from understanding needs to designing and running the programme, with governance, structure and policies set up so the work lasts. Recent work: Green Girl social impact programme.",
      competencies: ['Needs assessment and programme design', 'Institutional strengthening: governance, structure and core policies', 'Programme management and delivery', 'Communications and brand support', 'Resource mobilisation support'],
      methodology: how,
    },
    {
      title: 'Technical Advisory & Strategic Consulting', order: 2, icon: 'compass',
      summary: 'Governance, policy, organisational design and resource mobilisation advice for institutions and programmes.',
      intro: 'We advise governments, donor-funded programmes and organisations on strategy, policy and institutional design. Recent work: PBAT Youth Champions for Health advisory; GGHN Efficiency and Quality Advisory Group (EQAG).',
      competencies: ['Strategy, policy and institutional strengthening', 'Performance advisory across headquarters and state teams', 'Technical advisory, communications and reporting', 'Resource mobilisation'],
      methodology: how,
    },
    {
      title: 'Monitoring, Evaluation & Learning', order: 3, icon: 'chart',
      summary: 'Independent verification, data quality assessment, MEL systems and dashboards that give programme teams confidence in their numbers.',
      intro: 'Third party monitoring and data quality reviews, indicator frameworks, DHIS2 platforms and structured performance reviews, supervised with AssessMonitor, our AI assisted field monitoring dashboard. Recent work: Tiko SRH data quality assessments; TAConnect DHIS2 system.',
      competencies: ['Third party monitoring and independent verification', 'Routine data quality assessments and audits', 'Indicator frameworks, dashboards and DHIS2 platforms', 'Learning reviews, lessons documentation and case studies', 'Geo-referenced field monitoring'],
      methodology: how,
    },
    {
      title: 'Research & Evaluation', order: 4, icon: 'search',
      summary: 'Mixed methods evaluations, landscape and political economy analyses, and baseline to endline studies.',
      intro: 'Evidence designed around the decisions our partners need to make. Recent work: Gombe MNCH assessments; Journey to Sustainability.',
      competencies: ['Baseline, midline, endline and end-of-project evaluations', 'Situation analyses and needs assessments', 'Social norms studies and GBV risk assessments', 'Household and population surveys', 'Facility readiness assessments'],
      methodology: how,
      evidence: [{ value: '11', label: 'LGAs covered by a statewide MNCH assessment' }, { value: '68', label: 'Health facilities assessed in 2026' }],
    },
    {
      title: 'Digital Solutions & Emerging Technologies', order: 5, icon: 'cpu',
      summary: 'AI tools, readiness and fluency assessments and AI governance support through AI4SID.',
      intro: 'AI4SID (Artificial Intelligence for Social Impact and Development) is our AI innovation platform. We build tools, grow skills, inform governance and help organisations bring AI into their programmes. Recent work: ImmuniWatch Nigeria; TBFusionAI.',
      competencies: ['AI solution development', 'AI integration in development programmes', 'AI capacity building', 'AI policy, ethics and governance', 'Research and knowledge'],
      methodology: how,
      evidence: [{ value: '9', label: 'AI tools developed through AI4SID' }, { value: '36,800+', label: 'Labelled posts used to train ImmuniWatch' }],
    },
    {
      title: 'Capacity Building & Leadership Development', order: 6, icon: 'users',
      summary: 'Applied training, mentoring, fellowships and communities of practice.',
      intro: 'Practical programmes in artificial intelligence, project management and institutional performance for organisations, governments and professionals across Africa.',
      competencies: ['Applied AI training', 'Project management (Project DPro, PMP preparation)', 'Monitoring, evaluation and research methods', 'Institutional performance and leadership development', 'Fellowships and communities of practice'],
      methodology: [
        { title: 'Understand', body: 'We start with your goals, staff roles and current skill levels.' },
        { title: 'Design', body: 'We tailor content, examples and format to your sector and team.' },
        { title: 'Deliver', body: 'Hands-on sessions, in person or virtual, with practical group work.' },
        { title: 'Measure', body: 'Pre/post assessments and evaluations, shared in a results report.' },
      ],
      evidence: [{ value: '700+', label: 'Professionals trained since 2024' }, { value: '19', label: 'Training cohorts delivered' }],
    },
  ].map((c) => ({ ...c, slug: slugify(c.title), ...PUBLISHED })));
  const cap = async (title: string) => (await Capability.findOne({ slug: slugify(title) }))?._id;

  // ---------- Projects ----------
  const T = (s: string) => term('thematic', s);
  const G = (s: string) => term('geography', s);
  const C = {
    impl: await cap('Implementation & Programme Management'),
    adv: await cap('Technical Advisory & Strategic Consulting'),
    mel: await cap('Monitoring, Evaluation & Learning'),
    res: await cap('Research & Evaluation'),
    digital: await cap('Digital Solutions & Emerging Technologies'),
  };

  await seedIfEmpty('projects', Project, async () => {
    const featured = [
      {
        title: 'Evidence for maternal and newborn care in Gombe State',
        client: 'ACEPHAP, for the EMBRACE project supported by Bloomberg Philanthropies', funder: 'Bloomberg Philanthropies',
        capability: C.res, thematicAreas: [await T('health')], geographies: [await G('gombe')],
        locationText: 'Gombe State', periodLabel: '2026', startYear: 2026, endYear: 2026,
        services: ['Research and assessment', 'Political economy analysis', 'AI assisted field monitoring'],
        summary: 'A landscape and political economy assessment of maternal, newborn and child health services across all 11 LGAs, followed by a readiness assessment of 35 facilities.',
        overview: 'We designed and led a landscape assessment and political economy analysis of maternal, newborn and child health services across all 11 LGAs, followed by a readiness assessment of 35 facilities chosen with the EMBRACE team. Field teams collected data electronically, supervised through an AI assisted dashboard with live quality checks.',
        deliverables: ['A landscape and political economy report with priority action pathways.', 'A readiness score and action list for each facility assessed.'],
        usage: 'The evidence gives EMBRACE and the state a shared basis for planning support on referral, staffing, equipment and supplies.',
        results: [{ value: '11', label: 'LGAs in the landscape assessment' }, { value: '35', label: 'Facilities assessed for readiness' }, { value: '12', label: 'Service domains reviewed' }],
        featured: true, caseStudy: true,
      },
      {
        title: "Strengthening data quality for Tiko's SRH programme",
        client: 'Tiko', capability: C.mel, thematicAreas: [await T('health')], geographies: [await G('fct'), await G('nasarawa')],
        locationText: 'Federal Capital Territory and Nasarawa State', periodLabel: 'June to December 2026', startYear: 2026, endYear: 2026,
        services: ['Routine data quality assessment', 'Supportive supervision', 'Quarterly insights'],
        summary: "Routine data quality assessments at partner facilities, each ending in a debrief, an agreed action plan and on site mentoring.",
        overview: "We carried out routine data quality assessments at partner facilities, checking facility registers against monthly summaries and the Tiko platform. Each visit ended with a debrief, an agreed action plan and on site mentoring for facility staff.",
        deliverables: ['Facility feedback and action plans after every visit.', 'Quarterly strategic insights reports with programme level priorities.', 'Practical recommendations on registers, stock management training and checks before data is submitted.'],
        usage: "The insights help Tiko focus its facility support where it will most improve the quality of programme data.",
        results: [{ value: '33', label: 'Facilities supported' }, { value: '35', label: 'Assessment visits' }, { value: '2', label: 'States: FCT and Nasarawa' }],
        featured: true, caseStudy: true,
      },
      {
        title: 'Journey to Sustainability: person centred HIV care in northern Nigeria',
        client: 'Georgetown Global Health Nigeria (GGHN), ACE2 project', funder: 'USAID', capability: C.res,
        thematicAreas: [await T('health')], geographies: [await G('kano'), await G('jigawa'), await G('bauchi')],
        locationText: 'Kano, Jigawa and Bauchi States', periodLabel: '2025', startYear: 2025, endYear: 2025,
        services: ['Outcome assessment', 'Mixed methods research', 'Stakeholder validation'],
        summary: 'A mixed methods outcome assessment of person centred HIV care and its sustainability in three northern states.',
        overview: 'As technical lead we designed the study protocol and tools, trained data collectors, oversaw fieldwork and led the analysis. The assessment combined a client survey across 15 facilities with interviews with clients and providers, and findings were validated with state ministries, PLHIV networks and implementing partners.',
        deliverables: ['An outcome assessment report on person centred care and sustainability, with recommendations tailored to each state.', 'Findings that highlighted strong client satisfaction, with over 76% of clients very satisfied with their care.'],
        usage: 'In the same year we led the GGHN Efficiency and Quality Advisory Group (EQAG), supporting headquarters and the three state teams in the final phase of the project.',
        results: [{ value: '491', label: 'Clients surveyed' }, { value: '15', label: 'Facilities' }, { value: '3', label: 'States' }],
        featured: true, caseStudy: true,
      },
      {
        title: "Managing Green Girl's social impact programme",
        client: 'Green Girl Company Limited, the social impact arm of Folio Group Nigeria', capability: C.impl,
        thematicAreas: [await T('corporate-social-impact'), await T('gender-and-gbv')], geographies: [await G('fct'), await G('lagos')],
        locationText: 'Abuja and Lagos', periodLabel: 'October 2025 to March 2026', startYear: 2025, endYear: 2026,
        services: ['Programme management', 'Programme design', 'Institutional strengthening', 'Communications'],
        summary: "AHFID managed Green Girl's social impact activities on behalf of Folio Group, from understanding needs to designing and running the programme.",
        overview: "AHFID managed Green Girl's social impact activities on behalf of Folio Group, from understanding needs to designing and running the programme.",
        activities: [
          'Needs assessment and programme design: a four pillar model covering dignity kits and outreach, the Green Girl Academy, safe spaces and production hubs.',
          'Institutional strengthening: governance, organisational structure and core policies for the programme.',
          'Green Girl Academy: curriculum, facilitator guide, workbooks and training of trainers, tested in an Abuja proof of concept.',
          'Communications: a communication plan, brand assets, website and email domain.',
          'Resource mobilisation: support to engage institutional funders and corporate partners.',
          'Digital tools: AMARA, an AI chatbot built by AI4SID for Academy participants.',
        ],
        featured: true, caseStudy: true,
      },
    ];

    // Selected engagements. Missing client/location/year in the source stay missing.
    const eng = (title: string, client: string | undefined, loc: string | undefined, year: string | undefined,
      role: string, capability: unknown, themes: unknown[], extra: Record<string, unknown> = {}) => ({
      title, client, locationText: loc, periodLabel: year, summary: role, role, capability,
      thematicAreas: themes, ...extra,
    });
    const H = await T('health'), GBV = await T('gender-and-gbv'), EDU = await T('education'), GOV = await T('governance-and-public-sector'),
      WEE = await T("womens-economic-empowerment"), CHILD = await T('children-and-social-protection'), AI = await T('digital-and-ai');

    const rows = [
      eng('ICHSSA 2 evidence generation and end of project report', 'ARFH (USAID funded)', 'Lagos, Kwara, Edo', '2024 to 2025', 'Harmonised final report and evidence products for a programme for orphans and vulnerable children. Endline evidence on HIV and OVC programming across 40 LGAs.', C.res, [CHILD!, H!], { geographies: [await G('lagos'), await G('kwara'), await G('edo')], startYear: 2024, endYear: 2025 }),
      eng('Efficiency and Quality Advisory Group (EQAG)', 'GGHN (USAID funded ACE2)', 'Kano, Jigawa, Bauchi', '2025', 'Performance advisory across headquarters and three states.', C.adv, [H!], { geographies: [await G('kano'), await G('jigawa'), await G('bauchi')], startYear: 2025, endYear: 2025 }),
      eng('AI and the Future of Work trainings', 'APIN, CCCRN, GGHN, AHNi; CLEEN Foundation (UNDP funded)', 'Abuja and Kano', '2026', 'Applied AI training for 106 staff.', C.digital, [AI!], { startYear: 2026, endYear: 2026 }),
      eng('HIV, TB and malaria data systems diagnostic review', 'IHVN', 'National', '2026', 'Review of programme data systems.', C.mel, [H!], { geographies: [await G('national')], startYear: 2026, endYear: 2026 }),
      eng('PBAT Youth Champions for Health Initiative', 'Office of the Special Adviser to the President on Health', '18 states', undefined, 'Technical advisory and communications support.', C.adv, [H!, GOV!]),
      eng('National HIV Health Sector Symposium', 'NASCP', 'National', undefined, 'Technical advisory, communications and reporting.', C.adv, [H!], { geographies: [await G('national')] }),
      eng('National Gender Based Violence Dashboard', 'FRED', 'Abuja', undefined, 'Inception technical advisory.', C.adv, [GBV!], { geographies: [await G('fct')] }),
      eng('DHIS2 data management system (TAMIS)', 'TAConnect', 'Multi state', undefined, 'Design and deployment of a DHIS2 system with mobile data collection.', C.mel, [H!], { geographies: [await G('multi-state')] }),
      eng('Situation analysis on female genital mutilation', 'UNFPA', 'Multi state', undefined, 'Situation analysis to inform programme design. Analysis of FGM prevalence, drivers and programme responses to inform advocacy and design.', C.res, [GBV!, H!], { geographies: [await G('multi-state')], funder: 'UNFPA' }),
      eng('GBV risk assessment and service mapping', 'World Bank and Kaduna State Planning and Budget Commission', 'Kaduna', undefined, 'Risk assessment and service mapping for the Kaduna PforR.', C.res, [GBV!], { geographies: [await G('kaduna')], funder: 'World Bank' }),
      eng('Social norms assessment, Nigeria for Women Project', 'World Bank supported NFWP', 'Ogun, Kebbi, Taraba, Abia, Niger', '2021', 'Social norms exploration to inform behaviour change: norms shaping household decisions, women\'s economic participation and GBV.', C.res, [WEE!, GBV!], { geographies: [await G('ogun'), await G('kebbi'), await G('taraba'), await G('abia'), await G('niger')], funder: 'World Bank', startYear: 2021, endYear: 2021 }),
      eng('GBV risk assessment, AGILE', 'Federal Ministry of Education and World Bank', 'Kano', '2019', 'Assessment to inform project design and risk mitigation: school-related GBV risks affecting adolescent girls\' enrolment and retention.', C.res, [GBV!, EDU!], { geographies: [await G('kano')], funder: 'World Bank', startYear: 2019, endYear: 2019 }),
      eng('Survey on sugar sweetened beverages', 'Gatefield', 'Nigeria', undefined, 'National survey.', C.res, [H!], { geographies: [await G('national')] }),
    ].map((p) => ({ ...p, ...PUBLISHED }));

    // Rows where the source has an unfilled [placeholder] for client/location: kept as drafts for AHFID to complete.
    const incomplete = [
      { ...eng('Service needs of key populations', undefined, 'Nigeria', undefined, 'Assessment of service needs.', C.res, [H!]), ...DRAFT },
      { ...eng('Community drug distributors and COVID-19 knowledge assessment', 'CBM', undefined, undefined, 'Assessment of MDA guideline adherence and COVID-19 knowledge.', C.res, [H!]), ...DRAFT },
    ];

    return [...featured, ...rows, ...incomplete].map((p: any) => ({
      ...p, slug: slugify(p.title),
      ...(p.status ? p : PUBLISHED),
    }));
  });

  // ---------- People ----------
  await seedIfEmpty('people', Person, () => {
    const p = (name: string, tier: string, role: string, extra: Record<string, unknown> = {}, order = 0) => ({
      name, slug: slugify(name), tier, role, order, ...PUBLISHED, ...extra,
    });
    return [
      p('Dr Kunle Kakanfo', 'executive', 'Managing Partner and CEO', {
        bio: 'Public health physician with about 15 years in public health MEL, analytics and donor programme management. Co-Chair, Research and Innovation, AI Global South Collaborative Network.',
        qualifications: ['MBChB', 'MPH', 'MBA', 'MSc Big Data', 'PMP'], expertise: ['Evaluation', 'Public health MEL', 'AI governance'],
      }, 1),
      p('Babatunde Oyawola', 'technical', 'Country Portfolio Lead | MEL Lead', {
        bio: '15+ years in strategic information, DHIS2, geospatial analytics and dashboards.',
        qualifications: ['MPH', 'MBA', 'Certified Data Scientist', 'PMP'], expertise: ['Data management and DQA', 'GIS and visualisation'],
      }, 2),
      p('Eno-Obong Etetim Etim', 'technical', 'Qualitative Research and Gender Lead', {
        bio: '7+ years leading mixed-methods studies on gender, SRH and RMNCH+ in 12+ states.',
        qualifications: ['MA Development Studies (Gender), Erasmus University'], expertise: ['Qualitative research', 'Gender and inclusion'],
      }, 3),
      p('Hafsah Abdulsalaam', 'technical', 'Technical Associate | Field and Data Quality', {
        bio: '3+ years in data quality assurance, M&E frameworks and DHIS2 data quality checks.',
        qualifications: ['MPH Health Policy (University of Ibadan)', 'PMP'], expertise: ['Data management and DQA'],
      }, 4),
      p('Adedamola Bafuwa', 'technical', 'Associate Manager, Insight & Special Project', {}, 5),
      p('Dr Toyin Akpan', 'associate', 'Evaluation Specialist', {
        bio: '27+ years; evaluations including UN-EU Spotlight baseline and Disability Rights Fund.',
        qualifications: ['PhD Urban and Regional Planning'], expertise: ['Evaluation', 'Gender and inclusion'],
      }, 10),
      p('Mukhtar A. Ijaiya', 'associate', 'Senior MEL and Quantitative Specialist', {
        bio: '10+ years in MEL systems, DQA and DHS surveys; R, Stata, SPSS, Power BI.',
        qualifications: ['MSc Public Health', 'PMP'], expertise: ['Quantitative research', 'GIS and visualisation'],
      }, 11),
      p('Dr Joseph Fadipe', 'associate', 'Data, Analytics and Evaluation Specialist', {
        bio: '12+ years in survey design and sampling; former M&E Manager, Plan International.',
        qualifications: ['MSc Health Economics', 'MPH'], expertise: ['Quantitative research', 'Knowledge management'],
      }, 12),
      p('Foyeke Oyedokun-Adebagbo', 'associate', 'SBC, Formative Research and Learning', {
        bio: '15+ years designing and evaluating SBC programmes; adolescent health and knowledge management.',
        qualifications: ['MPH Health Promotion', 'MBA'], expertise: ['Qualitative research', 'Knowledge management'],
      }, 13),
      p('Dr Bukar Inau Mshelia', 'associate', 'Humanitarian Health Specialist', {
        bio: '10+ years in North-East Nigeria: IDP camp health services and outbreak response.',
        qualifications: ['MBBS', 'MPH'], expertise: ['Humanitarian programming'],
      }, 14),
      p('Dr Okikiolu Badejo', 'associate', 'Health Policy and Systems Researcher', {
        bio: '15+ years; WHO consultant on the Humanitarian-Development-Peace Nexus.',
        qualifications: ['PhD Social Sciences', 'MSc Public Health', 'MBChB'], expertise: ['Humanitarian programming', 'Health systems research'],
      }, 15),
    ];
  });

  // ---------- Publications ----------
  const authorIds = (await Person.find({ slug: { $in: ['dr-kunle-kakanfo', 'babatunde-oyawola', 'hafsah-abdulsalaam'] } }).select('_id').lean()).map((x) => x._id);
  await seedIfEmpty('publications', Publication, () => [
    {
      title: 'Post-Deployment Monitoring of AI Solutions Across Africa: a systematic review', type: 'research-publication',
      authors: ['Kunle Kakanfo', 'Babatunde Oyawola', 'Hafsah Abdulsalaam'], authorPeople: authorIds,
      summary: 'Peer reviewed (MDPI). A systematic review of 160 records screened, 2018 to 2025. Fewer than 15% of deployed AI solutions reach sustained use with ongoing monitoring. The review points to community centred feedback, local capacity building and policy driven monitoring frameworks as the way to keep AI in Africa safe, effective and equitable after it is deployed.',
      tags: ['AI', 'Africa', 'systematic review'], featured: true,
    },
    { title: 'Social listening on AI for social good in HIV, hepatitis, TB, malaria and mental health', type: 'technical-report', date: new Date('2025-06-01'), summary: 'Social listening analysis of public discourse on AI for social good across five disease areas.', tags: ['AI', 'social listening'] },
    { title: 'Baseline social listening analysis of public discourse on immunisation and vaccination in Nigeria', type: 'technical-report', date: new Date('2025-12-01'), summary: 'Baseline analysis of public discourse on immunisation and vaccination in Nigeria.', tags: ['immunisation', 'social listening'] },
    { title: 'Understanding to Action: a social impact leader\'s guide to AI operationalisation in Nigeria', type: 'resource', authors: ['AI4SID'], summary: 'An AI4SID guide for social impact leaders on bringing AI into their organisations in Nigeria.', tags: ['AI', 'guide'] },
    { title: 'Upskilling and harnessing AI for public health: workshop report', type: 'technical-report', date: new Date('2025-11-01'), summary: 'Report on the AI for Public Health workshop in Abuja: 57 professionals from 23 organisations, including six government agencies.', tags: ['AI', 'public health', 'training'] },
  ].map((p) => ({ ...p, slug: slugify(p.title), ...PUBLISHED })));

  // ---------- Programmes ----------
  await seedIfEmpty('programmes', Programme, async () => {
    const capBuild = await cap('Capacity Building & Leadership Development');
    const base = { capability: capBuild };
    const prog = (title: string, category: string, rest: Record<string, unknown>, order: number) => ({
      title, slug: slugify(title), category, section: 'capacity-building', order, ...PUBLISHED, ...base, ...rest,
    });
    return [
      prog('AI and the Future of Work', 'ai', {
        brand: 'AI4SID', audience: 'Staff of NGOs, health and development organisations, and public sector teams.', format: 'Two days in person, or a virtual cohort.',
        summary: 'AI fluency and everyday tools for writing, analysis and reporting, with group projects that produce working outputs.',
        topics: ['AI fluency and everyday tools for writing, analysis and reporting', 'Group projects that produce working outputs', 'Responsible, ethical and secure use at work'],
        delivered: ['APIN Public Health Initiatives', 'AHNi', 'CCCRN', 'GGHN', 'CLEEN Foundation (UNDP-funded)'],
        stats: [{ value: '+20 to 33pp', label: 'Knowledge gains in AI cohorts with pre/post tests' }], featured: true,
      }, 1),
      prog('AI for Public Health', 'ai', {
        brand: 'AI4SID', audience: 'Government health agencies, healthcare institutions, academia and civil society.', format: 'Capacity-building workshop.',
        summary: 'Where AI is being used in health, and where it is not ready.',
        topics: ['Where AI is being used in health, and where it is not ready', 'Workforce capacity for responsible AI adoption', 'Ethical and regulatory considerations'],
        delivered: ['57 participants from 23 organisations, including 6 government agencies'],
        stats: [{ value: '57', label: 'Professionals from 23 organisations' }],
      }, 2),
      prog('AI for Women in Development and the Public Sector', 'ai', {
        brand: 'AI4SID', audience: 'Women professionals in development organisations and government.', format: 'Virtual, built for large cohorts.',
        summary: 'Delivered with the Policy Innovation Centre in Abuja in March 2026, in three cohorts.',
        topics: ['AI fluency and confidence with everyday tools', 'Productivity gains in daily work', 'Bringing AI into public sector workflows'],
        stats: [{ value: '151', label: 'Women leaders in development and public service' }, { value: '96%', label: 'Felt more confident using AI' }],
      }, 3),
      prog('AI Leadership and Governance for Executives', 'ai', {
        brand: 'AI4SID', audience: 'Directors, heads of departments and senior public officials.', format: 'One to three days, tailored to the institution.',
        summary: 'Making informed decisions about AI, procurement and vendor oversight.',
        topics: ['Making informed decisions about AI', 'Procurement and vendor oversight for AI systems', 'Data protection, risk and an AI integration roadmap'],
      }, 4),
      prog('Project DPro: Project Management for Development Professionals', 'project-management', {
        audience: 'Project officers, managers and coordinators in NGOs and development programmes.', format: 'Classroom cohorts, single or multi-organisation.',
        summary: 'Project Management for Development Professionals on the PM4NGOs certification pathway.',
        topics: ['Work breakdown structures and scheduling', 'Risk management and MEAL', 'Stakeholder engagement, budgeting and cost control'],
        delivered: ['Palladium', 'Pro Health', 'GGHN', 'ECEWS', 'NACA', 'AHNi', 'CCCRN', 'NASCP'],
        stats: [{ value: '149', label: 'Professionals in three multi-organisation cohorts in 2025' }],
      }, 5),
      prog('PMP Certification Preparation', 'project-management', {
        audience: 'Professionals preparing for the Project Management Institute (PMI) PMP exam.', format: 'Instructor-led cohorts.',
        summary: 'Structured coverage of the exam content, practice questions and exam strategy.',
        topics: ['Structured coverage of the exam content', 'Practice questions and exam strategy', 'Applying PMP methods to real projects'], delivered: ['Pro Health', 'HSCL'],
      }, 6),
      prog('Monitoring, Evaluation and Research Methods', 'performance', {
        audience: 'Programme, M&E and research staff.', format: 'Workshop or short course.',
        summary: 'Designing results frameworks and indicators, data collection and research methods, measuring performance.',
        topics: ['Designing results frameworks and indicators', 'Data collection and research methods', 'Measuring performance and tracking outcomes'],
      }, 7),
      prog('Institutional Performance and Leadership Development', 'performance', {
        audience: 'Leadership teams and departments in public and non-profit institutions.', format: 'Tailored technical assistance and training.',
        summary: 'Diagnosing performance and capacity gaps, leadership and team development, change management and follow-up support.',
        topics: ['Diagnosing performance and capacity gaps', 'Leadership and team development', 'Change management and follow-up support'],
      }, 8),
      prog('AI Accelerator Programme', 'accelerator', {
        brand: 'AHFID × AI4SID', format: '12 week hybrid programme.',
        summary: 'Takes early career innovators from AI fundamentals to a working product. Cohort 1 ran from February to July 2026 and graduated in November 2026. With support from Afrilabs, ONDI/NITDA and the Young Innovation Leaders Fellowship.',
        // Sources disagree (portfolio: 28/14/10; deck: 30/14/9 and lists nine products). Deck figures used — confirm.
        stats: [{ value: '30', label: 'Participants competitively selected' }, { value: '14', label: 'Capstone projects submitted' }, { value: '9', label: 'Projects showcased at graduation' }],
        featured: true,
      }, 9),
      // Knowledge Hub programmes
      { title: 'AI Ethics and Governance Fellowship', slug: 'ai-ethics-and-governance-fellowship', category: 'fellowship', section: 'knowledge-hub', brand: 'With the Policy Innovation Centre', order: 1, ...PUBLISHED, ...base,
        format: '14 week virtual programme.',
        summary: 'Built applied AI governance skills among professionals in health, education, agriculture and economic inclusion, through live sessions, one to one mentoring and an applied capstone.',
        stats: [{ value: '14', label: 'Weeks' }, { value: '4', label: 'Sector tracks' }, { value: '21', label: 'Live learning sessions' }, { value: '42', label: 'Capstones assessed' }, { value: '84', label: 'Mean capstone score out of 100' }], featured: true },
      { title: 'AI in Health Summit', slug: 'ai-in-health-summit', category: 'summit', section: 'knowledge-hub', order: 2, ...PUBLISHED,
        dateLabel: '19 and 20 October 2026, Abuja', externalUrl: 'https://aiinhealthsummit.org',
        summary: "AHFID's annual convening of government, regulators, development partners, researchers, clinicians, technology companies and innovators to move Nigeria's AI in health agenda forward. 2026 theme: Catalyzing Country AI-in-Health Frameworks for Transformative Healthcare Systems. Five tracks; launch of WAIHEALTH, AHFID's Women in AI and Health platform." },
      { title: 'Development Sector Professionals Network (DSPN)', slug: 'development-sector-professionals-network', category: 'network', section: 'knowledge-hub', order: 3, ...PUBLISHED,
        summary: 'Built through the AHFID Conversations series: a peer learning network of development professionals.', stats: [{ value: '1,500+', label: 'Members' }] },
    ];
  });

  // ---------- Partners (logos from the live site where we have them; the rest are names until uploaded) ----------
  await seedIfEmpty('partners', Partner, () => {
    const logoFor: Record<string, string> = {
      'World Bank': 'partners/world-bank', UNFPA: 'partners/unfpa', Gatefield: 'partners/gatefield', CBM: 'partners/cbm',
      'Nigeria for Women Project (NFWP)': 'partners/nfwp', 'AGILE Project, Kaduna': 'partners/agile-kaduna',
      'National Agency for the Control of AIDS (NACA)': 'partners/naca', 'ARFH': 'partners/arfh',
      'Georgetown Global Health Nigeria (GGHN)': 'partners/gghn',
      // logos taken from the AI in Health Summit website, which lists these organisations
      'APIN Public Health Initiatives': 'partners/apin',
      'Center for Clinical Care and Clinical Research (CCCRN)': 'partners/cccrn',
      HALG: 'partners/halg',
      'Policy Innovation Centre': 'partners/policy-innovation-centre',
      // logos taken from each organisation's official website (or Wikimedia Commons where the site had none)
      'Achieving Health Nigeria Initiative (AHNi)': 'partners/ahni',
      'CLEEN Foundation': 'partners/cleen',
      Palladium: 'partners/palladium',
      USAID: 'partners/usaid',
      UNDP: 'partners/undp',
      'Bloomberg Philanthropies': 'partners/bloomberg',
      'Young Innovation Leaders Fellowship': 'partners/yilf',
      // from the AI in Health Summit website (AIM Lab, University of Toronto)
      'University of Toronto Artificial Intelligence Centre': 'partners/toronto-aimlab',
    };
    const mk = (kind: string, names: string[]) => names.map((name, i) => ({
      name, slug: slugify(name), kind, order: i, ...PUBLISHED,
      ...(logoFor[name] ? { logo: img(logoFor[name], `${name} logo`) } : {}),
    }));
    return [
      ...mk('client', ['Georgetown Global Health Nigeria (GGHN)', 'National Agency for the Control of AIDS (NACA)', 'ARFH', 'CBM', 'Gatefield',
        'APIN Public Health Initiatives', 'Achieving Health Nigeria Initiative (AHNi)', 'Center for Clinical Care and Clinical Research (CCCRN)',
        'CLEEN Foundation', 'Pro Health', 'Palladium', 'ECEWS', 'HALG', 'NASCP', 'HSCL']),
      ...mk('funder', ['World Bank', 'UNFPA', 'USAID', 'UNDP', 'Bloomberg Philanthropies']),
      ...mk('programme', ['Nigeria for Women Project (NFWP)', 'AGILE Project, Kaduna', 'University of Toronto Artificial Intelligence Centre',
        'Policy Innovation Centre', 'Afrilabs', 'ONDI/NITDA', 'Young Innovation Leaders Fellowship']),
    ];
  });

  // ---------- Testimonials ----------
  // Copied from the live homepage as the client asked. The content audit flags the roles as not matching AHFID's
  // institutional client base, so they are marked isPlaceholder until AHFID confirms or replaces them.
  await seedIfEmpty('testimonials', Testimonial, () => [
    { quote: 'I recently had the pleasure of engaging with AHFID and I must say, the experience was nothing short of exceptional. As someone who values solutions tailored to specific needs and a commitment to creating genuine value, I found AHFID to be a breath of fresh air in the realm of problem-solving.', author: 'Mark Paul', role: 'Software Engineer', order: 1 },
    { quote: 'From the moment I began working with them, it was evident that they are driven by a deep-seated conviction that the most rewarding opportunities stem from collaboration. Their approach is refreshingly holistic, emphasizing not just problem-solving, but also the importance of understanding and serving the communities they work with.', author: 'Vivian Martins', role: 'Business Owner', order: 2 },
    { quote: 'In a world where trust and authenticity are increasingly rare commodities, AHFID stands as a beacon of integrity and excellence. I am grateful for the opportunity to collaborate with such a remarkable team and look forward to witnessing the positive impact they continue to make in the world.', author: 'Harvey John', role: 'Project Manager', order: 3 },
  ].map((t) => ({ ...t, ...PUBLISHED, isPlaceholder: true })));

  // ---------- Jobs ----------
  await seedIfEmpty('jobs', Job, () => []); // none open: the public Careers page shows the empty state

  // ---------- Pages ----------
  await seedIfEmpty('pages', Page, () => [
    { title: 'Home', slug: 'home', ...PUBLISHED, content: {
      hero: {
        // Array of background media. type: 'image' | 'video'. Edit/add/reorder from the admin (Pages > Home).
        slides: heroPicks.map((p) => ({ type: 'image', src: A[p.key].url, alt: p.alt, position: '50% 40%' })),
        intervalMs: 7000,
      },
      heroText: { headline: 'Driving Innovation for a Healthier, More Prosperous Africa', highlight: 'Africa', subline: 'Research. Innovation. Strategic Advisory. Measurable Impact.', ctaLabel: 'Explore Our Work', ctaHref: '/our-work' },
      about: { eyebrow: 'Who We Are', heading: 'A leading African hub for innovation and development.', body: "AHFID partners with governments, development partners and communities to generate solutions for Africa's most pressing challenges.", linkLabel: 'Learn More', linkHref: '/who-we-are' },
      featured: { eyebrow: 'Featured Projects', heading: 'Proven Expertise. Measurable Impact.' },
      feature: {
        eyebrow: 'Convening', heading: 'AI in Health Summit',
        body: "Each year AHFID convenes the AI in Health Summit, bringing government, regulators, development partners, researchers, clinicians, technology companies and innovators together to move Nigeria's AI in health agenda forward.",
        meta: '19 and 20 October 2026, Abuja',
        image: featurePick ? { url: A[featurePick.key].url, publicId: A[featurePick.key].publicId, alt: featurePick.alt } : null,
        ctaLabel: 'Visit the summit site', ctaHref: 'https://aiinhealthsummit.org',
      },
      gallery: { eyebrow: 'In the room', heading: 'AI in Health Summit 2026', items: homeGalleryPicks.map(photo) },
      // Photos for the "Who we are" ring. Real summit pictures; labels are the session names from the summit gallery.
      portrait: {
        photos: [
          { key: 'summit/feature-121', label: 'Organisers, volunteers and staff', alt: "Summit organisers, volunteers and staff standing together on stage in front of the partners' backdrop" },
          { key: 'summit/gallery-038', label: 'Innovators presentation and award', alt: 'A prize being presented to an innovator on stage' },
          { key: 'summit/gallery-045', label: 'Agentic AI for health compute and interoperability', alt: 'Panellists seated on stage at a session on agentic AI' },
          { key: 'summit/gallery-173', label: 'Women in AI and Health special session', alt: 'Two speakers at the women in AI and health session' },
          { key: 'summit/gallery-170', label: 'AI in Health masterclass', alt: 'A facilitator addressing the audience at the AI in Health masterclass' },
          { key: 'summit/gallery-006', label: 'Innovation showcase', alt: 'Innovation showcase exhibitors standing at their display' },
        ].map((p) => ({ url: A[p.key].url, publicId: A[p.key].publicId, width: A[p.key].width, height: A[p.key].height, label: p.label, alt: p.alt })),
      },
      // Backdrop for the core values section: a real summit audience, shown greyscale under a dark overlay.
      values: { background: { url: A['summit/more-049'].url, publicId: A['summit/more-049'].publicId, alt: 'Delegates seated in the audience at the AI in Health Summit 2026' } },
      // From the Capability Portfolio, "How we support our partners". Text unchanged.
      outcomes: {
        eyebrow: 'What partners get',
        intro: 'We work alongside organisations where they are. Our role is to add evidence, systems and skills to what their teams already do, and to leave that capacity behind when the work ends.',
        items: [
          { title: 'Clear sight of performance', body: 'Independent data quality reviews and monitoring that give programme teams confidence in their numbers.' },
          { title: 'Evidence for planning and investment', body: 'Assessments and evaluations that show partners where their support will make the most difference.' },
          { title: 'Stronger institutions', body: 'Governance, systems and programme management support that help organisations grow and deliver.' },
          { title: 'Responsible use of AI', body: 'Training, tools and governance support that help institutions adopt AI safely and usefully.' },
        ],
      },
      // Background photographs for the banner: real summit pictures, cycled slowly, strongest on the right.
      cta: {
        text: "Let's work together to create lasting change across Africa.", label: 'Partner With Us', href: '/get-involved/partner-with-us',
        images: [
          { key: 'summit/hero-148', alt: 'Speakers and organisers standing together on the summit stage' },
          { key: 'summit/hero-000', alt: 'A speaker at the lectern addressing a full room' },
          { key: 'summit/hero-020', alt: 'A panel on artificial intelligence and robotics seated on a red stage' },
          { key: 'summit/hero-142', alt: 'Ministers and senior officials seated along a long table at the ministerial session' },
        ].map((p) => ({ url: A[p.key].url, publicId: A[p.key].publicId, alt: p.alt, width: A[p.key].width, height: A[p.key].height })),
      },
    } },
    { title: 'About AHFID', slug: 'about', ...PUBLISHED, content: {
      lead: 'A development consulting firm built to turn evidence into action.',
      body: ['Africa Hub for Innovation and Development (AHFID) works with governments, development partners, companies and the people they serve. We help them understand how their programmes are performing, strengthen the systems that deliver them, and adopt technology, including artificial intelligence, responsibly.',
        'We are a locally led development and management consulting firm headquartered in Abuja, with offices in Nairobi and Ottawa. Incorporated in 2020, formerly Research Hub Africa. Our work covers research and evaluation, data quality and monitoring, institutional strengthening, capacity building, strategy and policy advisory, and digital and AI solutions.'],
      sectors: ['Health', 'Gender and GBV', 'Education', "Women's economic empowerment", 'Governance and public sector', 'Children and social protection', 'Corporate social impact', 'Digital and AI'],
    } },
    { title: 'Our Approach', slug: 'our-approach', ...PUBLISHED, content: {
      steps: how,
      principles: ['Independence', 'Data to action', 'Technology where it helps', 'Context first', 'Lasting capacity'],
    } },
    { title: 'Privacy Policy', slug: 'privacy-policy', ...DRAFT, isPlaceholder: true, content: { body: ['[Privacy policy text to be provided by AHFID]'] } },
    { title: 'Terms of Use', slug: 'terms-of-use', ...DRAFT, isPlaceholder: true, content: { body: ['[Terms of use text to be provided by AHFID]'] } },
    { title: 'Accessibility Statement', slug: 'accessibility-statement', ...DRAFT, isPlaceholder: true, content: { body: ['[Accessibility statement to be provided by AHFID]'] } },
  ]);

  // ---------- Tools (AI4SID and dashboards; from the AI Capability deck and the Capability Portfolio) ----------
  await seedIfEmpty('tools', Tool, async () => {
    const digital = await cap('Digital Solutions & Emerging Technologies');
    const t = (name: string, rest: Record<string, unknown>, order: number) => ({
      name, slug: slugify(name), order, capability: digital, ...PUBLISHED, ...rest,
    });
    return [
      t('ImmuniWatch Nigeria', {
        stage: 'in-use', category: 'AI tool', featured: true,
        summary: 'Vaccine misinformation surveillance and counter-response. It collects public vaccine related posts from social media and identifies likely misinformation. A trained reviewer confirms each case, and only then does the platform draft a counter-response based on WHO and NPHCDA guidance, which the reviewer approves before it is sent.',
        howItWorks: ['Detect', 'Classify', 'Human review', 'Counter-response', 'Analytics'],
        stats: [{ value: '36,800+', label: 'Labelled posts used to train the model' }, { value: '5', label: 'Languages: English, Hausa, Yoruba, Igbo and Pidgin' }, { value: '2', label: 'Human checks before any response' }],
      }, 1),
      t('TBFusionAI', {
        stage: 'testing', category: 'AI tool', featured: true,
        summary: 'A browser based screening aid that combines a cough recording with routine clinical indicators, helping health workers decide who to refer for confirmatory TB testing. It is in testing, with clinical validation as the next step.',
        howItWorks: ['Record a cough in the browser or upload an audio file.', 'Add indicators: age, sex, cough duration, TB history, weight loss, fever, night sweats.', 'Screen: probable or unlikely TB, with a probability and confidence level.'],
        stats: [{ value: '67', label: 'Screening sessions in testing' }, { value: '<30 sec', label: 'From submission to result' }, { value: '96%+', label: 'Recall in development testing' }, { value: '94%+', label: 'F1 score in development testing' }],
      }, 2),
      t('AssessMonitor', { stage: 'in-use', category: 'AI tool', summary: 'AI assisted dashboard for supervising field assessments, with geo validation and live quality checks. It supervised data collection across all 11 LGAs and 35 facilities in the Gombe State assessment.' }, 3),
      t('AHFIDLearns', { stage: 'in-use', category: 'Platform', summary: 'Learning and assessment platform used across our AI training programmes. It ran assessments before and after every 2026 AI training.' }, 4),
      t('AMARA', { stage: 'in-use', category: 'AI tool', summary: "AI chatbot supporting Green Girl Academy participants. It answers participants' questions on the Academy curriculum." }, 5),
      t('Plan Am Well', { stage: 'in-use', category: 'App', summary: "AHFID's sexual and reproductive health app, giving users SRH information and support." }, 6),
      t('Multi-Disease Campaigns Dashboard', { category: 'Dashboard', summary: 'One view of malaria, nutrition, NTD, polio and other campaigns: where they run, when, and who supports them. Tracks 11 campaigns across 10 states.' }, 7),
      t('Intervention Targeting Dashboard', { category: 'Dashboard', summary: 'Ranks states and areas by need to help partners decide where to focus interventions.' }, 8),
      t('Health Investment and Performance Dashboard', { category: 'Dashboard', summary: 'Tracks HIV, TB and malaria service coverage against targets and investment.' }, 9),
      t('ACETOWHITE', { stage: 'prototype', category: 'AI tool', summary: 'Smartphone based cervical cancer screening using computer vision.' }, 10),
      t('Lighthouse HealthConnect', { stage: 'proof-of-concept', category: 'AI tool', summary: 'Multilingual TB care chatbot for patients and providers.' }, 11),
      t('GAMSUWA', { stage: 'mvp', category: 'AI tool', summary: 'Predicts satisfaction and retention risk in HIV care.' }, 12),
      t('GBV Prevention Tool', { stage: 'mvp', category: 'AI tool', summary: 'Identifies GBV risk patterns to guide prevention.' }, 13),
      t('AI Readiness Platform', { stage: 'prototype', category: 'Platform', summary: 'Assesses AI readiness of individuals, teams and organisations.' }, 14),
      t('AI for Social Good Atlas', { stage: 'mvp', category: 'Platform', summary: 'Maps AI innovations for social good across Africa.' }, 15),
      t('Gbemiga BizDev Tracker', { stage: 'mvp', category: 'Platform', summary: 'Tracks funding opportunities for NGOs and funders.' }, 16),
    ];
  });

  // ---------- Get Involved pages (added only if missing, so edits made in the admin are never overwritten) ----------
  const getInvolved = [
    { title: 'Partner with us', slug: 'partner-with-us', content: {
      lead: 'We work with governments, development partners, companies and foundations. Tell us what your organisation is trying to achieve and where we might help.',
      audiences: [
        { who: 'Government ministries and agencies', help: 'Assessments and diagnostics; MEL systems and dashboards; AI readiness and governance support; training for public servants.' },
        { who: 'Development partners and donors', help: 'Evaluations; third party monitoring; data quality assessments; evidence products; implementation support.' },
        { who: 'Private sector and CSR', help: 'Management of social impact programmes; institutional set up; impact measurement.' },
        { who: 'Technology and academic partners', help: 'Co-development and validation of AI tools; joint research; fellowship and accelerator partnership.' },
        { who: 'Foundations and impact investors', help: 'Support to validate and scale AI4SID tools and AHFID programmes.' },
      ] } },
    { title: 'Collaborate with us', slug: 'collaborate-with-us', content: {
      lead: 'We collaborate on research, evaluation methods, and the design and validation of tools, including AI tools built through AI4SID. This is for joint work between technical teams, separate from funding or service relationships.' } },
    { title: 'Consultancy opportunities', slug: 'consultancy-opportunities', content: {
      lead: 'AHFID engages associate experts project by project. If your expertise fits our areas of work, tell us about your background and the kind of assignments you take on.' } },
    { title: 'General enquiries', slug: 'general-enquiries', content: {
      lead: 'Questions, feedback or something we have not covered. Our team will reply by email.' } },
  ];
  const galleryPicks = picks.filter((p) => p.role === 'gallery' || p.role === 'more');
  const albums = [...new Set(galleryPicks.map((p) => p.session))].map((title) => ({
    title, items: galleryPicks.filter((p) => p.session === title).map(photo),
  }));
  getInvolved.push({ title: 'Gallery', slug: 'gallery', content: {
    eyebrow: 'In pictures', heading: 'AI in Health Summit 2026',
    intro: 'Photographs from the sessions, exhibition and receptions of the 2026 summit in Abuja.', albums } } as never);
  for (const p of getInvolved) {
    if (!(await Page.exists({ slug: p.slug }))) {
      await Page.create({ ...p, ...PUBLISHED });
      console.log(`[seed] page added: ${p.slug}`);
    }
  }

  console.log('[seed] done');
}

// CLI: `npm run seed` (against MONGODB_URI). With the embedded dev DB, the server seeds itself on start.
if (require.main === module) {
  (async () => {
    await connectDatabase();
    await runSeed();
    await disconnectDatabase();
  })().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
