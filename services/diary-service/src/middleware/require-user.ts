import { Request, Response, NextFunction } from 'express';

// Chain of Responsibility: звено цепочки — пропускает дальше только запросы
// с идентификатором пользователя, проставленным API Gateway после проверки JWT
export function requireUser(req: Request, res: Response, next: NextFunction) {
  const userId = req.header('x-user-id');
  if (!userId) return res.status(401).json({ error: 'Нет идентификатора пользователя' });
  res.locals.userId = userId;
  next();
}
