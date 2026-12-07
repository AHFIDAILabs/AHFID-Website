import { Schema, model } from 'mongoose';
import { imageSchema, publishableFields, ref, statSchema } from './_shared';

/** Project is the hub: other records link to it by reference rather than duplicating text. */
const projectSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, sparse: true },
    summary: String,
    client: String,
    funder: String,
    partners: [String],
    capability: ref('Capability'),
    thematicAreas: [ref('Term')],
    geographies: [ref('Term')],
    /** Human readable, e.g. "Kano, Jigawa and Bauchi States" */
    locationText: String,
    /** Human readable, e.g. "June to December 2026". Source dates are often partial. */
    periodLabel: String,
    startYear: Number,
    endYear: Number,
    ongoing: { type: Boolean, default: false },
    services: [String],
    heroImage: imageSchema,
    /** Further project photographs, shown on the project page. At most 12. */
    gallery: [imageSchema],
    overview: String,
    challenge: String,
    objectives: [String],
    role: String,
    methodology: String,
    activities: [String],
    deliverables: [String],
    results: [statSchema],
    lessons: String,
    usage: String,
    featured: { type: Boolean, default: false },
    caseStudy: { type: Boolean, default: false },
    publications: [ref('Publication')],
    people: [ref('Person')],
    relatedProjects: [ref('Project')],
    ...publishableFields,
  },
  { timestamps: true },
);
// Default list sort is -featured -endYear -createdAt; each filter the API exposes is covered with `status` first.
projectSchema.index({ status: 1, featured: -1, endYear: -1, createdAt: -1 });
projectSchema.index({ status: 1, caseStudy: 1, featured: -1, endYear: -1, createdAt: -1 });
projectSchema.index({ status: 1, capability: 1 });
projectSchema.index({ status: 1, thematicAreas: 1 });
projectSchema.index({ status: 1, geographies: 1 });

export const Project = model('Project', projectSchema);
