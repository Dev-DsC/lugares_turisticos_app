import type { RequestHandler } from 'express';
import { Usuario } from '../models/usuario.model';
import { verificarToken } from '../utils/jwt';
import { AppError } from './error';

export const requireAuth: RequestHandler = async (req, _res, next) => {
  try {
    const cabecera = req.headers.authorization;
    if (!cabecera || !cabecera.startsWith('Bearer ')) {
      throw new AppError(401, 'Autenticación requerida');
    }
    let id: string;
    try {
      id = verificarToken(cabecera.slice(7).trim());
    } catch {
      throw new AppError(401, 'Token inválido o expirado');
    }
    const usuario = await Usuario.findById(id).select('role').lean();
    if (!usuario) throw new AppError(401, 'Token inválido o expirado');
    req.user = { id, role: usuario.role };
    next();
  } catch (err) {
    next(err);
  }
};

export function requireRole(role: 'admin'): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError(401, 'Autenticación requerida'));
    if (req.user.role !== role) return next(new AppError(403, 'No tienes permiso para realizar esta acción'));
    next();
  };
}
