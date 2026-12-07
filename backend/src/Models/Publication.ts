import { Schema, model } from 'mongoose';
import { fileSchema, imageSchema, publishableFields, ref } from './_shared';

export const PUBLICATION_TYPES = [
  'research-publication',
  'technical-report',
  'policy-brief',
  'article',
  'news',
  'event',
  'webinar',
  'resource',
  'unclassified',
] as const;

const publicationSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, sparse: true },
    type: { type: String, enum: PUBLICATION_TYPES, default: 'unclassified' },
    summary: String,
    /** Rich text or markdown body, or an executive summary. */
    body: String,
    authors: [String],
    authorPeople: [ref('Person')],
    date: Date,
    coverImage: imageSchema,
    file: fileSchema,
    externalUrl: String,
    tags: [String],
    featured: { type: Boolean, default: false },
    projects: [ref('Project')],
    relatedPublications: [ref('Publication')],
    /** Only used when type is event or webinar. */
    event: { startsAt: Date, endsAt: Date, location: String, registrationUrl: String },
    ...publishableFields,
  },
  { timestamps: true },
);
// Default list sort is -date -createdAt, optionally filtered by type.
publicationSchema.index({ status: 1, date: -1, createdAt: -1 });
publicationSchema.index({ status: 1, type: 1, date: -1, createdAt: -1 });

export const Publication = model('Publication', publicationSchema);
