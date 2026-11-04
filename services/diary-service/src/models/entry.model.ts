import { Schema, model, InferSchemaType } from 'mongoose';

// Model (MVC): запись дневника в базе diary_db
const entrySchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, default: '' },
    mood: { type: Number, min: 1, max: 5, default: 3 },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);
entrySchema.index({ userId: 1, date: -1 });
entrySchema.index({ userId: 1, tags: 1 });

export type EntryDoc = InferSchemaType<typeof entrySchema> & { _id: unknown };
export const Entry = model('Entry', entrySchema);
