import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { assetsRouter } from './modules/assets/assets.routes.js';
import { foldersRouter } from './modules/folders/folders.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { notebooksRouter } from './modules/notebooks/notebooks.routes.js';
import pagesRouter from './modules/pages/pages.routes.js';
import { profilesRouter } from './modules/profiles/profiles.routes.js';
import { searchRouter } from './modules/search/search.routes.js';
import { sharesRouter } from './modules/shares/shares.routes.js';
import { tasksRouter } from './modules/tasks/tasks.routes.js';
import { templatesRouter } from './modules/templates/templates.routes.js';
import { versionsRouter } from './modules/versions/versions.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin: env.APP_ORIGIN.split(',').map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('short'));
  }

  app.use('/health', healthRouter);
  app.use('/api/v1', apiRateLimiter);
  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/me', profilesRouter);
  app.use('/api/v1/folders', foldersRouter);
  app.use('/api/v1/notebooks', notebooksRouter);
  app.use('/api/v1/assets', assetsRouter);
  app.use('/api/v1/templates', templatesRouter);
  app.use('/api/v1/search', searchRouter);
  app.use('/api/v1', tasksRouter);
  app.use('/api/v1', versionsRouter);
  app.use('/api/v1', sharesRouter);
  app.use('/api/v1', pagesRouter);

  app.use((req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: `Route ${req.method} ${req.originalUrl} not found.`,
        details: [],
      },
      meta: { requestId: req.requestId ?? 'unknown' },
    });
  });

  app.use(errorHandler);

  return app;
}
