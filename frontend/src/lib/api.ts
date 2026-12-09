import type {
  Capability, Job, PageDoc, Tool, Partner, Person, Programme, Project, Publication, Settings, Term, Testimonial,
} from './types';

export const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
export const API_BASE = `${API_ORIGIN}/api/v1`;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.ahfid.org').replace(/\/+$/, '');

const isProductionBuild = process.env.NEXT_PHASE === 'phase-production-build';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const memo = new Map<string, Promise<unknown>>();

/** GET with retry and backoff (the API host may be waking up during a build). Returns null on failure. */
async function request<T>(path: string): Promise<{ data: T; meta?: { pages?: number } } | null> {
  const url = `${API_BASE}${path}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as { data: T; meta?: { pages?: number } };
    } catch (err) {
      if (attempt === 3) {
        console.warn(`[api] giving up on ${path}: ${(err as Error).message}`);
        return null;
      }
      await sleep(1000 * 2 ** attempt);
    }
  }
  return null;
}

function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  // In `next dev` the module stays alive between edits, so never serve stale CMS data there.
  if (process.env.NODE_ENV === 'development') return fn();
  if (!memo.has(key)) memo.set(key, fn());
  return memo.get(key) as Promise<T>;
}

/** Fetches every page of a list endpoint. */
async function listAll<T>(resource: string, query = '', required = false): Promise<T[]> {
  return cached(`list:${resource}?${query}`, async () => {
    const out: T[] = [];
    for (let page = 1; page <= 20; page++) {
      const r = await request<T[]>(`/${resource}?limit=100&page=${page}${query ? `&${query}` : ''}`);
      if (!r) {
        // An unreachable API must stop a production build; publishing an empty site would be worse.
        if (isProductionBuild) throw new Error(`Content API unreachable while fetching "${resource}" (${API_BASE}). Refusing to build an incomplete site.`);
        break;
      }
      out.push(...r.data);
      if (!r.meta?.pages || page >= r.meta.pages) break;
    }
    // A reachable API that returns nothing (for example one connected to an empty database) must not be published either.
    if (required && isProductionBuild && out.length === 0) throw new Error(`Content API returned no "${resource}" (${API_BASE}). Refusing to build a site with no content. Check the API's MONGODB_URI and MONGODB_DB_NAME.`);
    return out;
  });
}

async function one<T>(resource: string, slug: string): Promise<T | null> {
  return cached(`one:${resource}/${slug}`, async () => (await request<T>(`/${resource}/${encodeURIComponent(slug)}`))?.data ?? null);
}

export const getSettings = () => cached('settings', async () => {
  const data = (await request<Settings>('/settings'))?.data;
  if (!data && isProductionBuild) throw new Error(`Content API has no site settings (${API_BASE}). Refusing to build an incomplete site. Check the API's MONGODB_URI and MONGODB_DB_NAME, and that the database was seeded.`);
  return data ?? ({} as Settings);
});
export const getPage = (slug: string) => one<PageDoc>('pages', slug);
export const getCapabilities = () => listAll<Capability>('capabilities', 'sort=order', true);
export const getCapability = (slug: string) => one<Capability>('capabilities', slug);
export const getProjects = () => listAll<Project>('projects', '', true);
export const getProject = (slug: string) => one<Project>('projects', slug);
export const getPublications = () => listAll<Publication>('publications');
export const getPublication = (slug: string) => one<Publication>('publications', slug);
export const getPeople = () => listAll<Person>('people', '', true);
export const getPerson = (slug: string) => one<Person>('people', slug);
export const getProgrammes = () => listAll<Programme>('programmes');
export const getProgramme = (slug: string) => one<Programme>('programmes', slug);
export const getPartners = () => listAll<Partner>('partners', '', true);
export const getTestimonials = () => listAll<Testimonial>('testimonials');
export const getJobs = () => listAll<Job>('jobs');
export const getJob = (slug: string) => one<Job>('jobs', slug);
export const getTools = () => listAll<Tool>('tools', 'sort=order');
export const getTool = (slug: string) => one<Tool>('tools', slug);
export const getTerms = () => listAll<Term>('terms');

/* ---- Client-side calls (forms, search) ---- */
export class ApiError extends Error {
  constructor(message: string, public status: number, public fields?: Record<string, string>) {
    super(message);
  }
}

export const OFFLINE_MESSAGE = 'You appear to be offline. Forms need a connection, so nothing was sent. Reconnect and try again.';
// navigator.onLine is not reliable (it can report online with no route), so a failed request gets the same plain wording.
export const NETWORK_MESSAGE = 'You appear to be offline, or the server cannot be reached. Forms need a connection, so nothing was sent. Check your connection and try again.';

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new ApiError(OFFLINE_MESSAGE, 0);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(typeof navigator !== 'undefined' && navigator.onLine === false ? OFFLINE_MESSAGE : NETWORK_MESSAGE, 0);
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fields: Record<string, string> = {};
    for (const d of json?.error?.details ?? []) if (d?.path) fields[d.path] = d.message;
    throw new ApiError(json?.error?.message || 'Something went wrong. Please try again.', res.status, fields);
  }
  return json.data as T;
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { signal });
  if (!res.ok) throw new ApiError('Request failed', res.status);
  return (await res.json()).data as T;
}
