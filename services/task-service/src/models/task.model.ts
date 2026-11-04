import { Schema, model, InferSchemaType } from 'mongoose';

export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export const STATUSES = ['PLANNED', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const;

// Model (MVC): задача на день в базе task_db
const taskSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // YYYY-MM-DD
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '' },
    priority: { type: String, enum: PRIORITIES, default: 'MEDIUM' },
    startTime: { type: String, default: null, match: /^\d{2}:\d{2}$/ }, // HH:MM
    status: { type: String, enum: STATUSES, default: 'PLANNED' },
  },
  { timestamps: true }
);
taskSchema.index({ userId: 1, date: 1 });

export type TaskDoc = InferSchemaType<typeof taskSchema> & { _id: unknown };
export const Task = model('Task', taskSchema);
