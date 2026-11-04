import { Request, Response, NextFunction } from 'express';
import { Task } from '../models/task.model';
import { taskView } from '../views/task.view';
import { sortTasks } from '../sort.strategy';

const EDITABLE = ['title', 'description', 'priority', 'startTime', 'status', 'date'] as const;

function pick(body: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const k of EDITABLE) if (body[k] !== undefined) out[k] = body[k];
  return out;
}

// Controller (MVC): CRUD задач; каждый запрос ограничен владельцем (userId)
export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const filter: Record<string, unknown> = { userId: res.locals.userId };
    if (req.query.date) filter.date = String(req.query.date);
    const tasks = await Task.find(filter).lean();
    res.json(sortTasks(tasks as never, String(req.query.sort ?? 'time')).map(taskView as never));
  } catch (e) {
    next(e);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await Task.create({ ...pick(req.body ?? {}), userId: res.locals.userId });
    res.status(201).json(taskView(task));
  } catch (e) {
    next(e);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: res.locals.userId },
      pick(req.body ?? {}),
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ error: 'Задача не найдена' });
    res.json(taskView(task));
  } catch (e) {
    next(e);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const r = await Task.deleteOne({ _id: req.params.id, userId: res.locals.userId });
    res.json({ deleted: r.deletedCount === 1 });
  } catch (e) {
    next(e);
  }
}
