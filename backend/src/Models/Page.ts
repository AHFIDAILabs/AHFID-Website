import { Schema, model } from 'mongoose';
import { publishableFields } from './_shared';

/**
 * Editable page copy (Home, About, Our Approach, legal pages...). `content` is a free-form object keyed by
 * section so the admin can edit blocks without code changes.
 */
const pageSchema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    content: { type: Schema.Types.Mixed, default: {} },
    ...publishableFields,
  },
  { timestamps: true, minimize: false },
);

export const Page = model('Page', pageSchema);
