import { Schema, model } from 'mongoose';
import { publishableFields } from './_shared';

export const JOB_TYPES = ['full-time', 'part-time', 'contract', 'consultancy', 'internship', 'volunteer'] as const;

const jobSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, sparse: true },
    type: { type: String, enum: JOB_TYPES, default: 'full-time' },
    location: String,
    summary: String,
    description: String,
    requirements: [String],
    deadline: Date,
    applyEmail: String,
    applyUrl: String,
    ...publishableFields,
  },
  { timestamps: true },
);

jobSchema.index({ status: 1, createdAt: -1 });

export const Job = model('Job', jobSchema);
