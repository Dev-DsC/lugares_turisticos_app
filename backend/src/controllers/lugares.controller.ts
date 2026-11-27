import type { Request, Response } from 'express';
import type { QueryFilter } from 'mongoose';
import { AppError } from '../middleware/error';
import { Lugar, recalcularValoracion, type ILugar } from '../models/lugar.model';
import { Usuario } from '../models/usuario.model';
import type { ComentarioInput, ListadoQuery, LugarInput } from '../schemas/lugar.schema';
import { escapeRegex } from '../utils/escape-regex';

const SIN_DETALLE = '-comentarios -autor -__v';

/** Devuelve el lugar con autores públicos (solo nombre, nunca email) y reseñas de más reciente a más antigua. */
async function lugarPublico(id: string) {
  const lugar = await Lugar.findById(id)
    .select('-__v')
    .populate({ path: 'autor', select: 'nombre' })
    .populate({ path: 'comentarios.autor', select: 'nombre' })
    .lean();
  if (!lugar) throw new AppError(404, 'Lugar no encontrado');
  lugar.comentarios = [...lugar.comentarios].sort(
    (a, b) => new Date(b.fechaCreacion).getTime() - new Date(a.fechaCreacion).getTime(),
  ) as typeof lugar.comentarios;
  return lugar;
}

async function buscarLugarDoc(id: string) {
  const lugar = await Lugar.findById(id);
  if (!lugar) throw new AppError(404, 'Lugar no encontrado');
  return lugar;
}

export async function listar(req: Request, res: Response): Promise<void> {
  const { q, categoria, orden, page, limit } = req.validated?.query as ListadoQuery;
  const filtro: QueryFilter<ILugar> = {};
  if (categoria) filtro.categoria = categoria;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filtro.$or = [{ nombre: rx }, { ciudad: rx }, { pais: rx }];
  }
  const sort: Record<string, 1 | -1> =
    orden === 'valoracion'
      ? { valoracionPromedio: -1, totalValoraciones: -1, nombre: 1 }
      : orden === 'recientes'
        ? { createdAt: -1, _id: -1 }
        : { nombre: 1 };

  const [data, total] = await Promise.all([
    Lugar.find(filtro)
      .select(SIN_DETALLE)
      .collation({ locale: 'es' })
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Lugar.countDocuments(filtro),
  ]);
  res.json({ data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}

export async function mapa(_req: Request, res: Response): Promise<void> {
  const data = await Lugar.find({ ubicacion: { $exists: true, $ne: null } })
    .select(SIN_DETALLE)
    .collation({ locale: 'es' })
    .sort({ nombre: 1 })
    .lean();
  res.json(data);
}

export async function detalle(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  res.json(await lugarPublico(id));
}

export async function crear(req: Request, res: Response): Promise<void> {
  const datos = req.validated?.body as LugarInput;
  const lugar = await Lugar.create({ ...datos, autor: req.user?.id });
  res.status(201).json(await lugarPublico(lugar.id));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const datos = req.validated?.body as LugarInput;
  const lugar = await buscarLugarDoc(id);
  lugar.set({ ...datos, ubicacion: datos.ubicacion ?? undefined });
  if (!datos.ubicacion) lugar.set('ubicacion', undefined);
  await lugar.save();
  res.json(await lugarPublico(id));
}

export async function eliminar(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const lugar = await Lugar.findByIdAndDelete(id);
  if (!lugar) throw new AppError(404, 'Lugar no encontrado');
  await Usuario.updateMany({ favoritos: lugar._id }, { $pull: { favoritos: lugar._id } });
  res.status(204).send();
}

// ---------- Reseñas ----------

export async function crearComentario(req: Request, res: Response): Promise<void> {
  const { id } = req.validated?.params as { id: string };
  const { texto, puntuacion } = req.validated?.body as ComentarioInput;
  const lugar = await buscarLugarDoc(id);
  const userId = req.user?.id ?? '';
  if (lugar.comentarios.some((c) => c.autor.toString() === userId)) {
    throw new AppError(409, 'Ya has reseñado este lugar');
  }
  lugar.comentarios.push({ texto, puntuacion, autor: userId, fechaCreacion: new Date() });
  recalcularValoracion(lugar);
  await lugar.save();
  res.status(201).json(await lugarPublico(id));
}

export async function editarComentario(req: Request, res: Response): Promise<void> {
  const { id, comentarioId } = req.validated?.params as { id: string; comentarioId: string };
  const { texto, puntuacion } = req.validated?.body as ComentarioInput;
  const lugar = await buscarLugarDoc(id);
  const comentario = lugar.comentarios.id(comentarioId);
  if (!comentario) throw new AppError(404, 'Reseña no encontrada');
  if (req.user?.role !== 'admin' && comentario.autor.toString() !== req.user?.id) {
    throw new AppError(403, 'No tienes permiso para modificar esta reseña');
  }
  comentario.texto = texto;
  comentario.puntuacion = puntuacion;
  comentario.fechaEdicion = new Date();
  recalcularValoracion(lugar);
  await lugar.save();
  res.json(await lugarPublico(id));
}

export async function eliminarComentario(req: Request, res: Response): Promise<void> {
  const { id, comentarioId } = req.validated?.params as { id: string; comentarioId: string };
  const lugar = await buscarLugarDoc(id);
  const comentario = lugar.comentarios.id(comentarioId);
  if (!comentario) throw new AppError(404, 'Reseña no encontrada');
  if (req.user?.role !== 'admin' && comentario.autor.toString() !== req.user?.id) {
    throw new AppError(403, 'No tienes permiso para eliminar esta reseña');
  }
  comentario.deleteOne();
  recalcularValoracion(lugar);
  await lugar.save();
  res.json(await lugarPublico(id));
}
