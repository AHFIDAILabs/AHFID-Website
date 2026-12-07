import { Schema, model } from 'mongoose';

export const TERM_KINDS = ['thematic', 'geography'] as const;

/** Thematic areas and geographies share one collection, split by `kind`. */
const termSchema = new Schema(
  {
    kind: { type: String, enum: TERM_KINDS, required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true },
    description: String,
    /** For geographies: state | country | region | national */
    level: String,
  },
  { timestamps: true },
);
// Unique per kind; its kind prefix also serves the ?kind= list filter. The list sorts by name.
termSchema.index({ kind: 1, slug: 1 }, { unique: true });
termSchema.index({ kind: 1, name: 1 });

export const Term = model('Term', termSchema);
