import { z } from 'zod';
import { ENQUIRY_STATUSES, ENQUIRY_TYPES, SUBSCRIBER_STATUSES } from '../Models';

export const submitEnquirySchema = z.object({
  type: z.enum(ENQUIRY_TYPES).default('general'),
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Enter a valid email address').max(200),
  organisation: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(40).optional(),
  subject: z.string().trim().max(200).optional(),
  message: z.string().trim().min(10, 'Please write at least a few words').max(5000),
  reference: z.string().trim().max(200).optional(),
  /** Honeypot: real users never fill this in. */
  website: z.string().optional(),
});

export const updateEnquirySchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  internalNotes: z.string().optional(),
});

export const subscribeSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  name: z.string().optional(),
  website: z.string().optional(),
});

export const updateSubscriberSchema = z.object({ status: z.enum(SUBSCRIBER_STATUSES) });
