import type { MetadataRoute } from 'next';
import { getCapabilities, getJobs, getPage, getPeople, getProgrammes, getProjects, getPublications, getTools, SITE_URL } from '@/lib/api';
import { GET_INVOLVED } from '@/lib/content';
import { HUB_RESERVED, TIER_SLUGS } from '@/lib/utils';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [caps, projects, pubs, people, programmes, jobs, tools] = await Promise.all([
    getCapabilities(), getProjects(), getPublications(), getPeople(), getProgrammes(), getJobs(), getTools(),
  ]);
  const galleryPage = await getPage('gallery');
  const hasGallery = Array.isArray(galleryPage?.content?.items) && galleryPage.content.items.length > 0;
  const paths = [
    ...(hasGallery ? ['/gallery/'] : []),
    '/', '/who-we-are/', '/who-we-are/vision-mission-values/', '/who-we-are/our-approach/', '/who-we-are/leadership-governance/', '/who-we-are/our-partners/',
    '/what-we-do/', '/our-work/', '/knowledge-hub/', '/people/', '/get-involved/', '/get-involved/careers/', '/contact/',
    ...GET_INVOLVED.map((g) => `/get-involved/${g.slug}/`),
    ...HUB_RESERVED.map((s) => `/knowledge-hub/${s}/`),
    ...Object.values(TIER_SLUGS).map((s) => `/people/${s}/`),
    ...caps.map((c) => `/what-we-do/${c.slug}/`),
    ...projects.map((p) => `/our-work/${p.slug}/`),
    ...pubs.filter((p) => p.slug && !HUB_RESERVED.includes(p.slug)).map((p) => `/knowledge-hub/${p.slug}/`),
    ...people.map((p) => `/people/${p.slug}/`),
    ...programmes.map((p) => `/programmes/${p.slug}/`),
    ...jobs.map((j) => `/get-involved/careers/${j.slug}/`),
    ...tools.filter((t) => t.featured && t.slug).map((t) => `/tools/${t.slug}/`),
  ];
  return paths.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: p === '/' ? 'weekly' : 'monthly', priority: p === '/' ? 1 : 0.6 }));
}
