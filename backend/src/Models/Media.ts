import { Schema, model } from 'mongoose';

const mediaSchema = new Schema(
  {
    name: String,
    url: { type: String, required: true },
    publicId: String,
    resourceType: { type: String, enum: ['image', 'video', 'raw'], default: 'image' },
    mime: String,
    bytes: Number,
    width: Number,
    height: Number,
    alt: String,
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

mediaSchema.index({ createdAt: -1 });

export const Media = model('Media', mediaSchema);
