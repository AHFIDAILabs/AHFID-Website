import { Schema, model } from 'mongoose';
import { imageSchema } from './_shared';

/** Site-wide settings singleton: contact details, offices, social links, headline stats, mission and values. */
const settingsSchema = new Schema(
  {
    key: { type: String, default: 'site', unique: true },
    siteName: String,
    tagline: String,
    logo: imageSchema,
    logoWhite: imageSchema,
    email: String,
    businessEmail: String,
    phones: [String],
    website: String,
    offices: [{ city: String, country: String, address: String, headquarters: Boolean, _id: false }],
    social: { linkedin: String, x: String, youtube: String, instagram: String, facebook: String },
    /** Headline stats. `verified:false` stats are hidden on the public site. */
    stats: [{ value: String, label: String, verified: { type: Boolean, default: false }, _id: false }],
    mission: String,
    vision: String,
    coreValues: [{ title: String, body: String, icon: String, _id: false }],
  },
  { timestamps: true },
);

export const Settings = model('Settings', settingsSchema);
