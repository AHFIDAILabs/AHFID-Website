import { Schema, model } from 'mongoose';

export const SUBSCRIBER_STATUSES = ['subscribed', 'unsubscribed'] as const;

const subscriberSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: String,
    status: { type: String, enum: SUBSCRIBER_STATUSES, default: 'subscribed' },
  },
  { timestamps: true },
);

subscriberSchema.index({ createdAt: -1 });
subscriberSchema.index({ status: 1 }); // dashboard subscriber count

export const Subscriber = model('Subscriber', subscriberSchema);
