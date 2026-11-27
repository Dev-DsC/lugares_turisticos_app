import cors from 'cors';
import express, { type Express } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { env, esTest } from './config/env';
import { errorHandler, notFound } from './middleware/error';
import { authRouter } from './routes/auth.routes';
import { lugaresRouter } from './routes/lugares.routes';
import { usuariosRouter } from './routes/usuarios.routes';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  if (env.TRUST_PROXY) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => {
        // Sin cabecera Origin (curl, apps nativas): se permite
        if (!origin || env.CORS_ORIGINS.includes(origin)) return cb(null, true);
        cb(null, false);
      },
    }),
  );
  if (!esTest) app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      skip: () => esTest,
      message: { mensaje: 'Demasiadas peticiones. Inténtalo de nuevo más tarde.' },
    }),
  );
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/salud', (_req, res) => {
    res.json({ estado: 'ok', db: mongoose.connection.readyState === 1 ? 'conectada' : 'desconectada' });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/lugares', lugaresRouter);
  app.use('/api/usuarios', usuariosRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
