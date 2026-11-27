import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { esTest } from '../config/env';
import * as ctrl from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { loginSchema, registroSchema } from '../schemas/auth.schema';

const limitadorAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => esTest,
  message: { mensaje: 'Demasiados intentos. Inténtalo de nuevo más tarde.' },
});

export const authRouter = Router();

authRouter.post('/registro', limitadorAuth, validate({ body: registroSchema }), ctrl.registro);
authRouter.post('/login', limitadorAuth, validate({ body: loginSchema }), ctrl.login);
authRouter.get('/me', requireAuth, ctrl.me);
