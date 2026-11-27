import mongoose from 'mongoose';
import { z } from 'zod';

export const objectId = z
  .string({ error: 'Identificador obligatorio' })
  .refine((v) => mongoose.isValidObjectId(v) && /^[0-9a-fA-F]{24}$/.test(v), 'Identificador no válido');

export const idParams = z.object({ id: objectId });
export const comentarioParams = z.object({ id: objectId, comentarioId: objectId });
export const lugarIdParams = z.object({ lugarId: objectId });
