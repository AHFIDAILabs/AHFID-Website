import { Schema } from 'mongoose';

export const STATUSES = ['draft', 'review', 'published', 'archived'] as const;

/** Media reference stored on content (Cloudinary or local upload). */
export const imageSchema = new Schema(
  { url: String, publicId: String, alt: String, width: Number, height: Number },
  { _id: false },
);

export const fileSchema = new Schema(
  { url: String, publicId: String, name: String, bytes: Number, mime: String },
  { _id: false },
);

export const seoSchema = new Schema({ title: String, description: String }, { _id: false });
export const titledBodySchema = new Schema({ title: String, body: String }, { _id: false });
export const statSchema = new Schema({ value: String, label: String }, { _id: false });

/** Fields every publishable content type carries. */
export const publishableFields = {
  status: { type: String, enum: STATUSES, default: 'draft' },
  publishedAt: Date,
  /** True for demo or unconfirmed content that AHFID has not verified. */
  isPlaceholder: { type: Boolean, default: false },
  seo: seoSchema,
};

export const ref = (name: string) => ({ type: Schema.Types.ObjectId, ref: name });
