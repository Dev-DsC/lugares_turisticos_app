import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { api, crearUsuario } from './helpers';

const datos = { nombre: 'Ana Pérez', email: 'Ana@Test.com', password: 'Password123!' };

describe('POST /api/auth/registro', () => {
  it('registra y devuelve 201 con token y usuario sin passwordHash', async () => {
    const res = await api().post('/api/auth/registro').send(datos);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).toMatchObject({ nombre: 'Ana Pérez', email: 'ana@test.com', role: 'user' });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('409 si el email ya existe', async () => {
    await api().post('/api/auth/registro').send(datos);
    const res = await api().post('/api/auth/registro').send({ ...datos, email: 'ana@test.com' });
    expect(res.status).toBe(409);
    expect(res.body.mensaje).toBeTruthy();
  });

  it('400 con detalles si hay datos inválidos', async () => {
    const res = await api().post('/api/auth/registro').send({ nombre: 'A', email: 'no-es-email', password: '123' });
    expect(res.status).toBe(400);
    const campos = res.body.detalles.map((d: { campo: string }) => d.campo);
    expect(campos).toEqual(expect.arrayContaining(['nombre', 'email', 'password']));
  });
});

describe('POST /api/auth/login', () => {
  it('200 con credenciales correctas', async () => {
    await api().post('/api/auth/registro').send(datos);
    const res = await api().post('/api/auth/login').send({ email: 'ana@test.com', password: datos.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario.email).toBe('ana@test.com');
  });

  it('401 con contraseña errónea', async () => {
    await api().post('/api/auth/registro').send(datos);
    const res = await api().post('/api/auth/login').send({ email: 'ana@test.com', password: 'otra-cosa-123' });
    expect(res.status).toBe(401);
    expect(res.body.mensaje).toBe('Credenciales inválidas');
  });

  it('401 con usuario inexistente', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'nadie@test.com', password: 'Password123!' });
    expect(res.status).toBe(401);
    expect(res.body.mensaje).toBe('Credenciales inválidas');
  });
});

describe('GET /api/auth/me', () => {
  it('200 con favoritos', async () => {
    const { auth, usuario } = await crearUsuario({ email: 'yo@test.com' });
    const res = await api().get('/api/auth/me').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.usuario).toMatchObject({ _id: usuario.id, email: 'yo@test.com', role: 'user', favoritos: [] });
  });

  it('401 sin token', async () => {
    expect((await api().get('/api/auth/me')).status).toBe(401);
  });

  it('401 con token firmado con otro secreto', async () => {
    const { usuario } = await crearUsuario();
    const falso = jwt.sign({ sub: usuario.id }, 'otro-secreto-distinto-de-al-menos-32-caracteres!!', { algorithm: 'HS256' });
    const res = await api().get('/api/auth/me').set('Authorization', `Bearer ${falso}`);
    expect(res.status).toBe(401);
  });
});
