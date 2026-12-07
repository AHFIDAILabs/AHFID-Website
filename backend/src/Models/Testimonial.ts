import { Schema, model } from 'mongoose';
import { imageSchema, publishableFields } from './_shared';

const testimonialSchema = new Schema(
  {
    quote: { type: String, required: true },
    author: { type: String, required: true },
    role: String,
    organisation: String,
    portrait: imageSchema,
    order: { type: Number, default: 0 },
    ...publishableFields,
  },
  { timestamps: true },
);

testimonialSchema.index({ status: 1, order: 1 });

export const Testimonial = model('Testimonial', testimonialSchema);
