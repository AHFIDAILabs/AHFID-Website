import { z } from 'zod';
import { STATUSES } from '../Models/_shared';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const imageItemZod = z.object({
  url: z.string().min(1),
  publicId: z.string().optional(),
  alt: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
});
export const imageZod = imageItemZod.nullable().optional();
/** A list of photographs (for example a project's gallery). */
export const imageListZod = z.array(imageItemZod).max(12).optional();

export const fileZod = z
  .object({
    url: z.string().min(1),
    publicId: z.string().optional(),
    name: z.string().optional(),
    bytes: z.number().optional(),
    mime: z.string().optional(),
  })
  .nullable()
  .optional();

export const seoZod = z.object({ title: z.string().optional(), description: z.string().optional() }).optional();
export const titledBodyZod = z.object({ title: z.string(), body: z.string().optional() });
export const statZod = z.object({ value: z.string(), label: z.string() });

/** Fields every publishable content type accepts. */
export const publishableZod = {
  status: z.enum(STATUSES).optional(),
  publishedAt: z.coerce.date().optional(),
  isPlaceholder: z.boolean().optional(),
  seo: seoZod,
};
