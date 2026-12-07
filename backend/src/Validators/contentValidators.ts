import { z } from 'zod';
import {
  JOB_TYPES, PARTNER_KINDS, PEOPLE_TIERS, PROGRAMME_CATEGORIES, PROGRAMME_SECTIONS, PUBLICATION_TYPES, TERM_KINDS, TOOL_STAGES,
} from '../Models';
import {
  fileZod, imageListZod, imageZod, objectId, publishableZod, statZod, titledBodyZod,
} from './common';

export const termSchema = z.object({
  kind: z.enum(TERM_KINDS),
  name: z.string().min(1),
  slug: z.string().min(1).optional(),
  description: z.string().optional(),
  level: z.string().optional(),
});

export const capabilitySchema = z.object({
  title: z.string().min(1),
  slug: z.string().optional(),
  order: z.number().optional(),
  icon: z.string().optional(),
  summary: z.string().optional(),
  intro: z.string().optional(),
  heroImage: imageZod,
  challenges: z.array(titledBodyZod).optional(),
  competencies: z.array(z.string()).optional(),
  methodology: z.array(titledBodyZod).optional(),
  evidence: z.array(statZod).optional(),
  ctaTitle: z.string().optional(),
  ctaText: z.string().optional(),
  relatedCapabilities: z.array(objectId).optional(),
  ...publishableZod,
});

export const projectSchema = z.object({
  title: z.string().min(1),
  slug: z.string().optional(),
  summary: z.string().optional(),
  client: z.string().optional(),
  funder: z.string().optional(),
  partners: z.array(z.string()).optional(),
  capability: objectId.nullable().optional(),
  thematicAreas: z.array(objectId).optional(),
  geographies: z.array(objectId).optional(),
  locationText: z.string().optional(),
  periodLabel: z.string().optional(),
  startYear: z.number().optional(),
  endYear: z.number().optional(),
  ongoing: z.boolean().optional(),
  services: z.array(z.string()).optional(),
  heroImage: imageZod,
  gallery: imageListZod,
  overview: z.string().optional(),
  challenge: z.string().optional(),
  objectives: z.array(z.string()).optional(),
  role: z.string().optional(),
  methodology: z.string().optional(),
  activities: z.array(z.string()).optional(),
  deliverables: z.array(z.string()).optional(),
  results: z.array(statZod).optional(),
  lessons: z.string().optional(),
  usage: z.string().optional(),
  featured: z.boolean().optional(),
  caseStudy: z.boolean().optional(),
  publications: z.array(objectId).optional(),
  people: z.array(objectId).optional(),
  relatedProjects: z.array(objectId).optional(),
  ...publishableZod,
});

export const publicationSchema = z.object({
  title: z.string().min(1),
  slug: z.string().optional(),
  type: z.enum(PUBLICATION_TYPES).optional(),
  summary: z.string().optional(),
  body: z.string().optional(),
  authors: z.array(z.string()).optional(),
  authorPeople: z.array(objectId).optional(),
  date: z.coerce.date().optional(),
  coverImage: imageZod,
  file: fileZod,
  externalUrl: z.string().optional(),
  tags: z.array(z.string()).optional(),
  featured: z.boolean().optional(),
  projects: z.array(objectId).optional(),
  relatedPublications: z.array(objectId).optional(),
  event: z
    .object({
      startsAt: z.coerce.date().optional(),
      endsAt: z.coerce.date().optional(),
      location: z.string().optional(),
      registrationUrl: z.string().optional(),
    })
    .optional(),
  ...publishableZod,
});

export const personSchema = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  tier: z.enum(PEOPLE_TIERS),
  role: z.string().optional(),
  bio: z.string().optional(),
  expertise: z.array(z.string()).optional(),
  qualifications: z.array(z.string()).optional(),
  portrait: imageZod,
  email: z.string().optional(),
  linkedin: z.string().optional(),
  order: z.number().optional(),
  projects: z.array(objectId).optional(),
  publications: z.array(objectId).optional(),
  ...publishableZod,
});

export const programmeSchema = z.object({
  title: z.string().min(1),
  slug: z.string().optional(),
  category: z.enum(PROGRAMME_CATEGORIES),
  section: z.enum(PROGRAMME_SECTIONS).optional(),
  brand: z.string().optional(),
  summary: z.string().optional(),
  audience: z.string().optional(),
  format: z.string().optional(),
  topics: z.array(z.string()).optional(),
  delivered: z.array(z.string()).optional(),
  stats: z.array(statZod).optional(),
  body: z.string().optional(),
  coverImage: imageZod,
  externalUrl: z.string().optional(),
  dateLabel: z.string().optional(),
  capability: objectId.nullable().optional(),
  featured: z.boolean().optional(),
  order: z.number().optional(),
  ...publishableZod,
});

export const partnerSchema = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  kind: z.enum(PARTNER_KINDS),
  logo: imageZod,
  url: z.string().optional(),
  description: z.string().optional(),
  order: z.number().optional(),
  ...publishableZod,
});

export const testimonialSchema = z.object({
  quote: z.string().min(1),
  author: z.string().min(1),
  role: z.string().optional(),
  organisation: z.string().optional(),
  portrait: imageZod,
  order: z.number().optional(),
  ...publishableZod,
});

export const jobSchema = z.object({
  title: z.string().min(1),
  slug: z.string().optional(),
  type: z.enum(JOB_TYPES).optional(),
  location: z.string().optional(),
  summary: z.string().optional(),
  description: z.string().optional(),
  requirements: z.array(z.string()).optional(),
  deadline: z.coerce.date().optional(),
  applyEmail: z.string().optional(),
  applyUrl: z.string().optional(),
  ...publishableZod,
});

export const pageSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  content: z.record(z.string(), z.any()).optional(),
  ...publishableZod,
});

export const toolSchema = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  stage: z.enum(TOOL_STAGES).optional(),
  category: z.string().optional(),
  summary: z.string().optional(),
  howItWorks: z.array(z.string()).optional(),
  stats: z.array(statZod).optional(),
  coverImage: imageZod,
  externalUrl: z.string().optional(),
  featured: z.boolean().optional(),
  order: z.number().optional(),
  capability: objectId.nullable().optional(),
  ...publishableZod,
});
