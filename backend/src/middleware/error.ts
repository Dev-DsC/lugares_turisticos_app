import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { esTest } from '../config/env';

export class AppError extends Error {
  constructor(
    public readonly status: number,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = 'AppError';
  }
}

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ mensaje: 'Ruta no encontrada' });
};

interface MongoDuplicado {
  code: number;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
}

function esDuplicado(err: unknown): err is MongoDuplicado {
  return typeof err === 'object' && err !== null && (err as { code?: unknown }).code === 11000;
}

function esErrorJson(err: unknown): boolean {
  if (!(err instanceof SyntaxError)) return false;
  const e = err as SyntaxError & { type?: string; status?: number };
  return e.type === 'entity.parse.failed' || e.status === 400;
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ mensaje: err.message });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({
      mensaje: 'Datos no válidos',
      detalles: err.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message })),
    });
    return;
  }
  if (esDuplicado(err)) {
    const campos = Object.keys(err.keyPattern ?? err.keyValue ?? {});
    const mensaje = campos.includes('email')
      ? 'El email ya está registrado'
      : campos.includes('nombre')
        ? 'Ya existe un lugar con ese nombre'
        : 'Registro duplicado';
    res.status(409).json({ mensaje });
    return;
  }
  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ mensaje: 'Identificador no válido' });
    return;
  }
  if (esErrorJson(err)) {
    res.status(400).json({ mensaje: 'JSON mal formado' });
    return;
  }
  const status = (err as { status?: number } | null)?.status;
  if (status === 413) {
    res.status(413).json({ mensaje: 'El cuerpo de la petición es demasiado grande' });
    return;
  }
  if (!esTest) console.error(err);
  res.status(500).json({ mensaje: 'Error interno del servidor' });
};
