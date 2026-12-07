import { Schema, model } from 'mongoose';
import { imageSchema, publishableFields, ref, statSchema } from './_shared';

export const TOOL_STAGES = ['in-use', 'testing', 'mvp', 'prototype', 'proof-of-concept'] as const;

/** AI4SID tools and AHFID dashboards (AssessMonitor, ImmuniWatch Nigeria, TBFusionAI...). */
const toolSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, sparse: true },
    /** Left empty when the source does not state a stage. */
    stage: { type: String, enum: TOOL_STAGES },
    category: String, // e.g. "AI tool", "Dashboard", "Platform"
    summary: String,
    /** How it works, step by step. */
    howItWorks: [String],
    stats: [statSchema],
    coverImage: imageSchema,
    externalUrl: String,
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    capability: ref('Capability'),
    ...publishableFields,
  },
  { timestamps: true },
);

// Default list sort is `order name`, optionally filtered by stage.
toolSchema.index({ status: 1, order: 1, name: 1 });
toolSchema.index({ status: 1, stage: 1, order: 1, name: 1 });

export const Tool = model('Tool', toolSchema);
