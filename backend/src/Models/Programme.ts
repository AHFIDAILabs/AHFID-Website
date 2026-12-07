import { Schema, model } from 'mongoose';
import { imageSchema, publishableFields, ref, statSchema } from './_shared';

export const PROGRAMME_CATEGORIES = [
  'ai', 'project-management', 'performance', 'accelerator', 'fellowship', 'summit', 'network',
] as const;
/** Where the programme is surfaced on the public site. */
export const PROGRAMME_SECTIONS = ['capacity-building', 'knowledge-hub'] as const;

const programmeSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, sparse: true },
    category: { type: String, enum: PROGRAMME_CATEGORIES, required: true },
    section: { type: String, enum: PROGRAMME_SECTIONS, default: 'capacity-building' },
    brand: String,
    summary: String,
    audience: String,
    format: String,
    topics: [String],
    delivered: [String],
    stats: [statSchema],
    body: String,
    coverImage: imageSchema,
    externalUrl: String,
    dateLabel: String,
    capability: ref('Capability'),
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    ...publishableFields,
  },
  { timestamps: true },
);

// Default list sort is `order title`, filtered by section (Capacity Building vs Knowledge Hub) or category.
programmeSchema.index({ status: 1, section: 1, order: 1, title: 1 });
programmeSchema.index({ status: 1, category: 1, order: 1 });

export const Programme = model('Programme', programmeSchema);
