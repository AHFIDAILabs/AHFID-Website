import { z } from 'zod';
import { imageZod } from './common';

export const settingsSchema = z.object({
  siteName: z.string().optional(),
  tagline: z.string().optional(),
  logo: imageZod,
  logoWhite: imageZod,
  email: z.string().optional(),
  businessEmail: z.string().optional(),
  phones: z.array(z.string()).optional(),
  website: z.string().optional(),
  offices: z
    .array(
      z.object({
        city: z.string(),
        country: z.string().optional(),
        address: z.string().optional(),
        headquarters: z.boolean().optional(),
      }),
    )
    .optional(),
  social: z.record(z.string(), z.string()).optional(),
  stats: z.array(z.object({ value: z.string(), label: z.string(), verified: z.boolean().optional() })).optional(),
  mission: z.string().optional(),
  vision: z.string().optional(),
  coreValues: z.array(z.object({ title: z.string(), body: z.string().optional(), icon: z.string().optional() })).optional(),
});
