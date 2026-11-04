import { EntryDoc } from '../models/entry.model';

// View (MVC) / DTO
export function entryView(e: EntryDoc) {
  return {
    id: String(e._id),
    date: e.date,
    title: e.title,
    content: e.content,
    mood: e.mood,
    tags: e.tags,
    createdAt: e.createdAt?.toISOString(),
    updatedAt: e.updatedAt?.toISOString(),
  };
}
