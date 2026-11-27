import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export function firmarToken(userId: string): string {
  const opciones: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ sub: userId }, env.JWT_SECRET, opciones);
}

export function verificarToken(token: string): string {
  const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    throw new Error('Token inválido');
  }
  return payload.sub;
}
