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

/** What the API actually answers right now, for the build log when it returns no content. */
async function diagnose(path: string): Promise<string> {
  const peek = async (u: string) => {
    try { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); return `HTTP ${r.status} ${(await r.text()).replace(/\s+/g, ' ').slice(0, 300)}`; }
    catch (e) { return `failed: ${(e as Error).message}`; }
  };
  return `request ${API_BASE}${path} -> ${await peek(`${API_BASE}${path}`)} | ${API_ORIGIN}/health -> ${await peek(`${API_ORIGIN}/health`)}`;
}

/** Production builds only: how long to wait for an API that answers with no content (it may be mid-redeploy). */
const EMPTY_RETRIES = Number(process.env.API_EMPTY_RETRIES || 6);
const EMPTY_WAIT_MS = Number(process.env.API_EMPTY_WAIT_MS || 10000);

/** Fetches every page of a list endpoint. */
async function listAll<T>(resource: string, query = '', required = false): Promise<T[]> {
  return cached(`list:${resource}?${query}`, async () => {
    for (let attempt = 0; ; attempt++) {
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
      if (out.length > 0 || !required || !isProductionBuild) return out;
      // A reachable API that returns nothing (an empty database, or an API being swapped out during a deploy) must not be
      // published. Wait and ask again before giving up.
      if (attempt >= EMPTY_RETRIES) throw new Error(`Content API returned no "${resource}" after ${EMPTY_RETRIES + 1} tries (${API_BASE}). Refusing to build a site with no content. Check the API's MONGODB_URI and MONGODB_DB_NAME. Diagnostics: ${await diagnose(`/${resource}?limit=100&page=1${query ? `&${query}` : ''}`)}`);
      console.warn(`[api] "${resource}" came back empty; retrying in ${EMPTY_WAIT_MS / 1000}s (${attempt + 1}/${EMPTY_RETRIES})`);
      await sleep(EMPTY_WAIT_MS);
    }
  });
}

async function one<T>(resource: string, slug: string): Promise<T | null> {
  return cached(`one:${resource}/${slug}`, async () => (await request<T>(`/${resource}/${encodeURIComponent(slug)}`))?.data ?? null);
}

export const getSettings = () => cached('settings', async () => {
  for (let attempt = 0; ; attempt++) {
    const data = (await request<Settings>('/settings'))?.data;
    if (data || !isProductionBuild) return data ?? ({} as Settings);
    if (attempt >= EMPTY_RETRIES) throw new Error(`Content API has no site settings after ${EMPTY_RETRIES + 1} tries (${API_BASE}). Refusing to build an incomplete site. Check the API's MONGODB_URI and MONGODB_DB_NAME, and that the database was seeded.`);
    console.warn(`[api] site settings missing; retrying in ${EMPTY_WAIT_MS / 1000}s (${attempt + 1}/${EMPTY_RETRIES})`);
    await sleep(EMPTY_WAIT_MS);
  }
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
