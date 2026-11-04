import { Request, Response, NextFunction } from 'express';
import { Entry } from '../models/entry.model';
import { entryView } from '../views/entry.view';

const EDITABLE = ['date', 'title', 'content', 'mood', 'tags'] as const;

function pick(body: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const k of EDITABLE) if (body[k] !== undefined) out[k] = body[k];
  if (Array.isArray(out.tags)) out.tags = (out.tags as string[]).map((t) => t.trim().toLowerCase()).filter(Boolean);
  return out;
}

// Controller (MVC): CRUD записей + поиск по дате и тегу
export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const filter: Record<string, unknown> = { userId: res.locals.userId };
    if (req.query.date) filter.date = String(req.query.date);
    if (req.query.tag) filter.tags = String(req.query.tag).toLowerCase();
    const entries = await Entry.find(filter).sort({ date: -1, createdAt: -1 }).limit(100);
    res.json(entries.map(entryView));
  } catch (e) {
    next(e);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const entry = await Entry.create({ ...pick(req.body ?? {}), userId: res.locals.userId });
    res.status(201).json(entryView(entry));
  } catch (e) {
    next(e);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const entry = await Entry.findOneAndUpdate(
      { _id: req.params.id, userId: res.locals.userId },
      pick(req.body ?? {}),
      { new: true, runValidators: true }
    );
    if (!entry) return res.status(404).json({ error: 'Запись не найдена' });
    res.json(entryView(entry));
  } catch (e) {
    next(e);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const r = await Entry.deleteOne({ _id: req.params.id, userId: res.locals.userId });
    res.json({ deleted: r.deletedCount === 1 });
  } catch (e) {
    next(e);
  }
}
