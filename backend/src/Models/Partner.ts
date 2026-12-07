import { Schema, model } from 'mongoose';
import { imageSchema, publishableFields } from './_shared';

export const PARTNER_KINDS = ['client', 'funder', 'programme', 'ecosystem'] as const;

const partnerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, sparse: true },
    kind: { type: String, enum: PARTNER_KINDS, required: true },
    logo: imageSchema,
    url: String,
    description: String,
    order: { type: Number, default: 0 },
    ...publishableFields,
  },
  { timestamps: true },
);

// Default list sort is `order name`, optionally filtered by kind.
partnerSchema.index({ status: 1, order: 1, name: 1 });
partnerSchema.index({ status: 1, kind: 1, order: 1, name: 1 });

export const Partner = model('Partner', partnerSchema);
