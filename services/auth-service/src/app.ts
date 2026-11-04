import express, { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { authRouter } from './routes/auth.routes';

// Factory Method: создание приложения (удобно для тестов)
export function createApp() {
  const app = express();
  app.use(express.json());

  // Health Check API для Kubernetes
  app.get('/health', (_req, res) => {
    const ok = mongoose.connection.readyState === 1;
    res.status(ok ? 200 : 503).json({ service: 'auth-service', db: ok ? 'up' : 'down' });
  });

  app.use('/auth', authRouter);

  // Последнее звено цепочки middleware — обработчик ошибок
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Внутренняя ошибка сервиса' });
  });
  return app;
}
