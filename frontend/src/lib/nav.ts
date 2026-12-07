export interface NavLink { label: string; href: string; description?: string }
export interface NavItem { label: string; href: string; children?: NavLink[]; dynamic?: 'capabilities' }

/** Primary navigation: the seven sections from the sitemap. Capability links are filled from the CMS. */
export const NAV: NavItem[] = [
  {
    label: 'Who we are',
    href: '/who-we-are/',
    children: [
      { label: 'About AHFID', href: '/who-we-are/' },
      { label: 'Vision, mission & values', href: '/who-we-are/vision-mission-values/' },
      { label: 'Our approach', href: '/who-we-are/our-approach/' },
      { label: 'Leadership & governance', href: '/who-we-are/leadership-governance/' },
      { label: 'Our partners', href: '/who-we-are/our-partners/' },
    ],
  },
  { label: 'What we do', href: '/what-we-do/', dynamic: 'capabilities' },
  {
    label: 'Our work',
    href: '/our-work/',
    children: [
      { label: 'All projects', href: '/our-work/' },
      { label: 'Projects by thematic area', href: '/our-work/?view=thematic' },
      { label: 'Projects by geography', href: '/our-work/?view=geography' },
      { label: 'Featured case studies', href: '/our-work/?view=case-studies' },
    ],
  },
  {
    label: 'Knowledge hub',
    href: '/knowledge-hub/',
    children: [
      { label: 'Research publications', href: '/knowledge-hub/research-publications/' },
      { label: 'Technical reports', href: '/knowledge-hub/technical-reports/' },
      { label: 'Policy briefs', href: '/knowledge-hub/policy-briefs/' },
      { label: 'Articles & insights', href: '/knowledge-hub/articles-insights/' },
      { label: 'News & updates', href: '/knowledge-hub/news-updates/' },
      { label: 'Events & webinars', href: '/knowledge-hub/events-webinars/' },
      { label: 'Programmes', href: '/knowledge-hub/programmes/' },
    ],
  },
  {
    label: 'People',
    href: '/people/',
    children: [
      { label: 'Board & governance', href: '/people/board-governance/' },
      { label: 'Executive leadership', href: '/people/executive-leadership/' },
      { label: 'Technical experts', href: '/people/technical-experts/' },
      { label: 'Research & innovation team', href: '/people/research-innovation/' },
      { label: 'Associates & consultants', href: '/people/associates-consultants/' },
    ],
  },
  {
    label: 'Get involved',
    href: '/get-involved/',
    children: [
      { label: 'Partner with us', href: '/get-involved/partner-with-us/' },
      { label: 'Careers', href: '/get-involved/careers/' },
      { label: 'Consultancy opportunities', href: '/get-involved/consultancy-opportunities/' },
      { label: 'Collaborate with us', href: '/get-involved/collaborate-with-us/' },
      { label: 'General enquiries', href: '/get-involved/general-enquiries/' },
    ],
  },
];

export const FOOTER_LEGAL: NavLink[] = [
  { label: 'Privacy policy', href: '/privacy-policy/' },
  { label: 'Terms of use', href: '/terms-of-use/' },
  { label: 'Accessibility statement', href: '/accessibility-statement/' },
];

/** Added to the Knowledge hub menu and footer only when the CMS gallery page has photographs. */
export const GALLERY_LINK: NavLink = { label: 'Gallery', href: '/gallery/' };
