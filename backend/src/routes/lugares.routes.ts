import { Router } from 'express';
import * as ctrl from '../controllers/lugares.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { comentarioParams, idParams } from '../schemas/common.schema';
import { comentarioInputSchema, listadoQuerySchema, lugarInputSchema } from '../schemas/lugar.schema';

export const lugaresRouter = Router();

lugaresRouter.get('/', validate({ query: listadoQuerySchema }), ctrl.listar);
lugaresRouter.get('/mapa', ctrl.mapa);
lugaresRouter.get('/:id', validate({ params: idParams }), ctrl.detalle);

lugaresRouter.post('/', requireAuth, requireRole('admin'), validate({ body: lugarInputSchema }), ctrl.crear);
lugaresRouter.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validate({ params: idParams, body: lugarInputSchema }),
  ctrl.actualizar,
);
lugaresRouter.delete('/:id', requireAuth, requireRole('admin'), validate({ params: idParams }), ctrl.eliminar);

lugaresRouter.post(
  '/:id/comentarios',
  requireAuth,
  validate({ params: idParams, body: comentarioInputSchema }),
  ctrl.crearComentario,
);
lugaresRouter.put(
  '/:id/comentarios/:comentarioId',
  requireAuth,
  validate({ params: comentarioParams, body: comentarioInputSchema }),
  ctrl.editarComentario,
);
lugaresRouter.delete(
  '/:id/comentarios/:comentarioId',
  requireAuth,
  validate({ params: comentarioParams }),
  ctrl.eliminarComentario,
);
