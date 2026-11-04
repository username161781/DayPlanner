import { TaskDoc } from '../models/task.model';

// View (MVC) / DTO
export function taskView(t: TaskDoc) {
  return {
    id: String(t._id),
    date: t.date,
    title: t.title,
    description: t.description,
    priority: t.priority,
    startTime: t.startTime,
    status: t.status,
    createdAt: t.createdAt?.toISOString(),
    updatedAt: t.updatedAt?.toISOString(),
  };
}
