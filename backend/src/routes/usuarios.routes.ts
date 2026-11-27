import { Router } from 'express';
import * as ctrl from '../controllers/usuarios.controller';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { lugarIdParams } from '../schemas/common.schema';

export const usuariosRouter = Router();

usuariosRouter.use(requireAuth);
usuariosRouter.get('/me/favoritos', ctrl.listarFavoritos);
usuariosRouter.put('/me/favoritos/:lugarId', validate({ params: lugarIdParams }), ctrl.agregarFavorito);
usuariosRouter.delete('/me/favoritos/:lugarId', validate({ params: lugarIdParams }), ctrl.quitarFavorito);
