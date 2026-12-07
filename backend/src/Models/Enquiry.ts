import { Schema, model } from 'mongoose';

export const ENQUIRY_TYPES = ['general', 'partner', 'collaborate', 'careers', 'consultancy', 'training'] as const;
export const ENQUIRY_STATUSES = ['new', 'read', 'replied', 'archived'] as const;

const enquirySchema = new Schema(
  {
    type: { type: String, enum: ENQUIRY_TYPES, default: 'general' },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    organisation: String,
    phone: String,
    subject: String,
    message: { type: String, required: true },
    /** Optional pointer to what the visitor was looking at (a job, a programme...). */
    reference: String,
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'new' },
    internalNotes: String,
  },
  { timestamps: true },
);

// The inbox sorts newest first and filters by status and/or type.
enquirySchema.index({ createdAt: -1 });
enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ type: 1, createdAt: -1 });

export const Enquiry = model('Enquiry', enquirySchema);
