import { Schema, model } from 'mongoose';
import { imageSchema, publishableFields, ref } from './_shared';

export const PEOPLE_TIERS = ['board', 'executive', 'technical', 'research', 'associate', 'advisory'] as const;

const personSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, sparse: true },
    tier: { type: String, enum: PEOPLE_TIERS, required: true },
    role: String,
    bio: String,
    expertise: [String],
    qualifications: [String],
    portrait: imageSchema,
    email: String,
    linkedin: String,
    order: { type: Number, default: 0 },
    projects: [ref('Project')],
    publications: [ref('Publication')],
    ...publishableFields,
  },
  { timestamps: true },
);
// Default list sort is `order name`, optionally filtered by tier.
personSchema.index({ status: 1, order: 1, name: 1 });
personSchema.index({ status: 1, tier: 1, order: 1, name: 1 });

export const Person = model('Person', personSchema);
