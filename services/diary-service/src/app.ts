import express, { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { entryRouter } from './routes/entry.routes';

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    const ok = mongoose.connection.readyState === 1;
    res.status(ok ? 200 : 503).json({ service: 'diary-service', db: ok ? 'up' : 'down' });
  });

  app.use('/entries', entryRouter);

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ error: err.message });
    }
    console.error(err);
    res.status(500).json({ error: 'Внутренняя ошибка сервиса' });
  });
  return app;
}
