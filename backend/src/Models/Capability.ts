import { Schema, model } from 'mongoose';
import { imageSchema, publishableFields, ref, statSchema, titledBodySchema } from './_shared';

/** One of the six "What We Do" capability pages. */
const capabilitySchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, sparse: true },
    order: { type: Number, default: 0 },
    icon: String,
    summary: String,
    intro: String,
    heroImage: imageSchema,
    challenges: [titledBodySchema],
    competencies: [String],
    methodology: [titledBodySchema],
    evidence: [statSchema],
    ctaTitle: String,
    ctaText: String,
    relatedCapabilities: [ref('Capability')],
    ...publishableFields,
  },
  { timestamps: true },
);

// Public list: published, ordered.
capabilitySchema.index({ status: 1, order: 1 });

export const Capability = model('Capability', capabilitySchema);
