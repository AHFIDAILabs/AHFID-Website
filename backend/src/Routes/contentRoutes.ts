import { Router } from 'express';
import type { ZodObject, ZodRawShape } from 'zod';
import { createContentController } from '../Controllers/contentController';
import { optionalAuth, requireAuth, requireRole } from '../Middlewares/auth';
import {
  Capability, Job, Page, Partner, Person, Programme, Project, Publication, Term, Testimonial, Tool,
} from '../Models';
import type { ContentResource } from '../Services/contentService';
import {
  capabilitySchema, jobSchema, pageSchema, partnerSchema, personSchema, programmeSchema, projectSchema,
  publicationSchema, termSchema, testimonialSchema, toolSchema,
} from '../Validators/contentValidators';

/**
 *   GET    /            list (public: published only; staff: ?all=1 for every status)
 *   GET    /:idOrSlug   detail
 *   POST   /            create          (admin | editor)
 *   PUT    /:id         update          (admin | editor)
 *   PATCH  /:id/status  change status   (admin | editor; publishing is admin only)
 *   DELETE /:id         delete          (admin)
 */
function contentRouter(resource: ContentResource, schema: ZodObject<ZodRawShape>): Router {
  const router = Router();
  const c = createContentController(resource, schema);
  const staff = [requireAuth, requireRole('admin', 'editor')];

  router.get('/', optionalAuth, c.list);
  router.get('/:idOrSlug', optionalAuth, c.getOne);
  router.post('/', ...staff, c.create);
  router.put('/:id', ...staff, c.update);
  if (resource.publishable) router.patch('/:id/status', ...staff, c.setStatus);
  router.delete('/:id', requireAuth, requireRole('admin'), c.remove);
  return router;
}

export const termRoutes = contentRouter(
  { model: Term, searchFields: ['name'], filterFields: ['kind'], sort: 'name', slugFrom: 'name' },
  termSchema,
);

export const capabilityRoutes = contentRouter(
  {
    model: Capability, searchFields: ['title', 'summary'], filterFields: ['isPlaceholder'], sort: 'order',
    publishable: true, slugFrom: 'title',
  },
  capabilitySchema,
);

export const projectRoutes = contentRouter(
  {
    model: Project,
    searchFields: ['title', 'summary', 'client', 'locationText'],
    filterFields: ['featured', 'caseStudy', 'capability', 'thematicAreas', 'geographies', 'isPlaceholder'],
    populate: ['capability', 'thematicAreas', 'geographies', 'publications', 'people'],
    sort: '-featured -endYear -createdAt',
    publishable: true,
    slugFrom: 'title',
  },
  projectSchema,
);

export const publicationRoutes = contentRouter(
  {
    model: Publication,
    searchFields: ['title', 'summary', 'tags'],
    filterFields: ['type', 'featured', 'isPlaceholder'],
    populate: ['projects', 'authorPeople'],
    sort: '-date -createdAt',
    publishable: true,
    slugFrom: 'title',
  },
  publicationSchema,
);

export const personRoutes = contentRouter(
  {
    model: Person,
    searchFields: ['name', 'role', 'expertise'],
    filterFields: ['tier', 'isPlaceholder'],
    populate: ['projects', 'publications'],
    sort: 'order name',
    publishable: true,
    slugFrom: 'name',
  },
  personSchema,
);

export const partnerRoutes = contentRouter(
  {
    model: Partner, searchFields: ['name'], filterFields: ['kind', 'isPlaceholder'], sort: 'order name',
    publishable: true, slugFrom: 'name',
  },
  partnerSchema,
);

export const testimonialRoutes = contentRouter(
  {
    model: Testimonial, searchFields: ['author', 'organisation', 'quote'], filterFields: ['isPlaceholder'],
    sort: 'order', publishable: true,
  },
  testimonialSchema,
);

export const programmeRoutes = contentRouter(
  {
    model: Programme,
    searchFields: ['title', 'summary', 'audience'],
    filterFields: ['category', 'section', 'featured', 'isPlaceholder'],
    populate: ['capability'],
    sort: 'order title',
    publishable: true,
    slugFrom: 'title',
  },
  programmeSchema,
);

export const jobRoutes = contentRouter(
  {
    model: Job, searchFields: ['title', 'location'], filterFields: ['type', 'isPlaceholder'], sort: '-createdAt',
    publishable: true, slugFrom: 'title',
  },
  jobSchema,
);

export const pageRoutes = contentRouter(
  { model: Page, searchFields: ['title', 'slug'], filterFields: ['isPlaceholder'], sort: 'slug', publishable: true },
  pageSchema,
);

export const toolRoutes = contentRouter(
  {
    model: Tool,
    searchFields: ['name', 'summary'],
    filterFields: ['stage', 'category', 'featured', 'isPlaceholder'],
    populate: ['capability'],
    sort: 'order name',
    publishable: true,
    slugFrom: 'name',
  },
  toolSchema,
);
