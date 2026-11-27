import type { Request, Response } from 'express';
import { AppError } from '../middleware/error';
import { Lugar } from '../models/lugar.model';
import { Usuario } from '../models/usuario.model';

export async function listarFavoritos(req: Request, res: Response): Promise<void> {
  const usuario = await Usuario.findById(req.user?.id).select('favoritos').lean();
  if (!usuario) throw new AppError(401, 'Token inválido o expirado');
  const data = await Lugar.find({ _id: { $in: usuario.favoritos } })
    .select('-comentarios -autor -__v')
    .collation({ locale: 'es' })
    .sort({ nombre: 1 })
    .lean();
  res.json(data);
}

export async function agregarFavorito(req: Request, res: Response): Promise<void> {
  const { lugarId } = req.validated?.params as { lugarId: string };
  if (!(await Lugar.exists({ _id: lugarId }))) throw new AppError(404, 'Lugar no encontrado');
  const usuario = await Usuario.findByIdAndUpdate(
    req.user?.id,
    { $addToSet: { favoritos: lugarId } },
    { returnDocument: 'after' },
  ).select('favoritos');
  if (!usuario) throw new AppError(401, 'Token inválido o expirado');
  res.json({ favoritos: usuario.favoritos.map((f) => f.toString()) });
}

export async function quitarFavorito(req: Request, res: Response): Promise<void> {
  const { lugarId } = req.validated?.params as { lugarId: string };
  const usuario = await Usuario.findByIdAndUpdate(req.user?.id, { $pull: { favoritos: lugarId } }, { returnDocument: 'after' }).select(
    'favoritos',
  );
  if (!usuario) throw new AppError(401, 'Token inválido o expirado');
  res.json({ favoritos: usuario.favoritos.map((f) => f.toString()) });
}
