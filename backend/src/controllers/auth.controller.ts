import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import { AppError } from '../middleware/error';
import { Usuario, type IUsuario } from '../models/usuario.model';
import type { LoginInput, RegistroInput } from '../schemas/auth.schema';
import { firmarToken } from '../utils/jwt';

const BCRYPT_COST = 12;
// Hash señuelo precalculado: se compara siempre, exista o no el usuario (evita enumeración por tiempo)
const HASH_SENUELO = bcrypt.hashSync('contrasena-senuelo-no-valida', BCRYPT_COST);

interface UsuarioBase extends Pick<IUsuario, 'nombre' | 'email' | 'role'> {
  _id: { toString(): string };
  favoritos?: { toString(): string }[];
}

export function serializarUsuario(u: UsuarioBase, conFavoritos = false) {
  return {
    _id: u._id.toString(),
    nombre: u.nombre,
    email: u.email,
    role: u.role,
    ...(conFavoritos ? { favoritos: (u.favoritos ?? []).map((f) => f.toString()) } : {}),
  };
}

export async function registro(req: Request, res: Response): Promise<void> {
  const { nombre, email, password } = req.validated?.body as RegistroInput;
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const usuario = await Usuario.create({ nombre, email, passwordHash, role: 'user' });
  res.status(201).json({ token: firmarToken(usuario.id), usuario: serializarUsuario(usuario) });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.validated?.body as LoginInput;
  const usuario = await Usuario.findOne({ email }).select('+passwordHash');
  const coincide = await bcrypt.compare(password, usuario?.passwordHash ?? HASH_SENUELO);
  if (!usuario || !coincide) throw new AppError(401, 'Credenciales inválidas');
  res.json({ token: firmarToken(usuario.id), usuario: serializarUsuario(usuario) });
}

export async function me(req: Request, res: Response): Promise<void> {
  const usuario = await Usuario.findById(req.user?.id);
  if (!usuario) throw new AppError(401, 'Token inválido o expirado');
  res.json({ usuario: serializarUsuario(usuario, true) });
}
