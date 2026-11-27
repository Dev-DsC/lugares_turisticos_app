import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../src/app';
import { Lugar, type Categoria } from '../src/models/lugar.model';
import { Usuario } from '../src/models/usuario.model';
import { firmarToken } from '../src/utils/jwt';

export const app = createApp();
export const api = () => request(app);

// Hash de bajo coste solo para tests (acelera la creación de usuarios por BD)
const hashRapido = bcrypt.hashSync('Password123!', 4);

export async function crearUsuario(opts: { nombre?: string; email?: string; role?: 'user' | 'admin' } = {}) {
  const usuario = await Usuario.create({
    nombre: opts.nombre ?? 'Usuario Test',
    email: opts.email ?? `u${Math.random().toString(36).slice(2, 10)}@test.com`,
    passwordHash: hashRapido,
    role: opts.role ?? 'user',
  });
  return { usuario, token: firmarToken(usuario.id), auth: { Authorization: `Bearer ${firmarToken(usuario.id)}` } };
}

export const crearAdmin = () => crearUsuario({ nombre: 'Admin Test', email: 'admin@test.com', role: 'admin' });

export const lugarBase = {
  nombre: 'Machu Picchu',
  descripcion: 'Ciudadela inca del siglo XV situada en lo alto de los Andes peruanos.',
  ciudad: 'Cusco',
  pais: 'Perú',
  categoria: 'historico' as Categoria,
  imagen: 'https://example.com/machu.jpg',
  ubicacion: { lat: -13.1631, lng: -72.545 },
};

export async function crearLugarDirecto(over: Partial<typeof lugarBase> = {}) {
  return Lugar.create({ ...lugarBase, ...over });
}
