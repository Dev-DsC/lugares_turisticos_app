import { describe, expect, it } from 'vitest';
import { Usuario } from '../src/models/usuario.model';
import { api, crearAdmin, crearLugarDirecto, crearUsuario, lugarBase } from './helpers';

describe('GET /api/lugares', () => {
  it('lista paginada con meta', async () => {
    for (let i = 1; i <= 5; i++) await crearLugarDirecto({ nombre: `Lugar ${i}` });
    const res = await api().get('/api/lugares?page=2&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
    expect(res.body.data[0].comentarios).toBeUndefined();
  });

  it('rechaza limit > 50 con 400', async () => {
    expect((await api().get('/api/lugares?limit=500')).status).toBe(400);
  });

  it('busca por q en nombre, ciudad y país sin distinguir mayúsculas', async () => {
    await crearLugarDirecto({ nombre: 'Machu Picchu', ciudad: 'Cusco', pais: 'Perú' });
    await crearLugarDirecto({ nombre: 'Kioto', ciudad: 'Kioto', pais: 'Japón' });
    expect((await api().get('/api/lugares?q=MACHU')).body.data).toHaveLength(1);
    expect((await api().get('/api/lugares?q=cusc')).body.data).toHaveLength(1);
    expect((await api().get(`/api/lugares?q=${encodeURIComponent('japón')}`)).body.data).toHaveLength(1);
  });

  it('q con caracteres especiales de regex no provoca 500', async () => {
    await crearLugarDirecto();
    for (const q of ['(.*', '[', '\\', '.*', '+++', '$^']) {
      const res = await api().get(`/api/lugares?q=${encodeURIComponent(q)}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    }
  });

  it('filtra por categoría', async () => {
    await crearLugarDirecto({ nombre: 'A Playa', categoria: 'playa' });
    await crearLugarDirecto({ nombre: 'B Monte', categoria: 'montana' });
    const res = await api().get('/api/lugares?categoria=playa');
    expect(res.body.data.map((l: { nombre: string }) => l.nombre)).toEqual(['A Playa']);
    expect((await api().get('/api/lugares?categoria=marte')).status).toBe(400);
  });

  it('ordena por valoración descendente', async () => {
    const a = await crearLugarDirecto({ nombre: 'Aaa' });
    const b = await crearLugarDirecto({ nombre: 'Bbb' });
    const { auth } = await crearUsuario();
    await api().post(`/api/lugares/${a.id}/comentarios`).set(auth).send({ texto: 'Regular', puntuacion: 2 });
    const otro = await crearUsuario();
    await api().post(`/api/lugares/${b.id}/comentarios`).set(otro.auth).send({ texto: 'Genial', puntuacion: 5 });
    const res = await api().get('/api/lugares?orden=valoracion');
    expect(res.body.data.map((l: { nombre: string }) => l.nombre)).toEqual(['Bbb', 'Aaa']);
  });

  it('/mapa devuelve solo lugares con ubicación', async () => {
    await crearLugarDirecto({ nombre: 'Con ubicación' });
    await crearLugarDirecto({ nombre: 'Sin ubicación', ubicacion: undefined });
    const res = await api().get('/api/lugares/mapa');
    expect(res.status).toBe(200);
    expect(res.body.map((l: { nombre: string }) => l.nombre)).toEqual(['Con ubicación']);
  });
});

describe('GET /api/lugares/:id', () => {
  it('200 con detalle', async () => {
    const l = await crearLugarDirecto();
    const res = await api().get(`/api/lugares/${l.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ _id: l.id, nombre: 'Machu Picchu', valoracionPromedio: 0, totalValoraciones: 0 });
    expect(res.body.comentarios).toEqual([]);
  });

  it('404 si no existe y 400 si el id es inválido', async () => {
    expect((await api().get('/api/lugares/64b7f0f2f2f2f2f2f2f2f2f2')).status).toBe(404);
    expect((await api().get('/api/lugares/no-es-un-id')).status).toBe(400);
  });

  it('el detalle no contiene ningún email', async () => {
    const lugar = await crearLugarDirecto();
    const admin = await crearAdmin();
    const u = await crearUsuario({ nombre: 'Lucía', email: 'lucia.secreta@test.com' });
    await api().post(`/api/lugares/${lugar.id}/comentarios`).set(u.auth).send({ texto: 'Precioso', puntuacion: 5 });
    await api().put(`/api/lugares/${lugar.id}`).set(admin.auth).send(lugarBase);
    const creado = await api().post('/api/lugares').set(admin.auth).send({ ...lugarBase, nombre: 'Otro sitio' });
    const detalle = await api().get(`/api/lugares/${lugar.id}`);
    for (const body of [detalle.body, creado.body]) {
      const json = JSON.stringify(body);
      expect(json).not.toContain('@');
      expect(json).not.toContain('email');
    }
    expect(detalle.body.comentarios[0].autor).toEqual({ _id: u.usuario.id, nombre: 'Lucía' });
    expect(creado.body.autor).toEqual({ _id: admin.usuario.id, nombre: 'Admin Test' });
  });
});

describe('POST /api/lugares', () => {
  it('403 como usuario normal y 401 sin token', async () => {
    const { auth } = await crearUsuario();
    expect((await api().post('/api/lugares').set(auth).send(lugarBase)).status).toBe(403);
    expect((await api().post('/api/lugares').send(lugarBase)).status).toBe(401);
  });

  it('201 como admin', async () => {
    const { auth } = await crearAdmin();
    const res = await api().post('/api/lugares').set(auth).send(lugarBase);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ nombre: 'Machu Picchu', categoria: 'historico', comentarios: [] });
    expect(res.body.createdAt).toBeTruthy();
  });

  it('409 por nombre duplicado con distinta capitalización', async () => {
    const { auth } = await crearAdmin();
    await api().post('/api/lugares').set(auth).send(lugarBase);
    const res = await api().post('/api/lugares').set(auth).send({ ...lugarBase, nombre: 'MACHU PICCHU' });
    expect(res.status).toBe(409);
    expect(res.body.mensaje).toMatch(/nombre/i);
  });

  it('400 si la imagen es http://', async () => {
    const { auth } = await crearAdmin();
    const res = await api().post('/api/lugares').set(auth).send({ ...lugarBase, imagen: 'http://example.com/a.jpg' });
    expect(res.status).toBe(400);
    expect(res.body.detalles[0].campo).toBe('imagen');
  });

  it('400 con ubicación fuera de rango', async () => {
    const { auth } = await crearAdmin();
    const res = await api().post('/api/lugares').set(auth).send({ ...lugarBase, ubicacion: { lat: 100, lng: 0 } });
    expect(res.status).toBe(400);
  });
});

describe('PUT y DELETE /api/lugares/:id', () => {
  it('edita como admin y 403 como usuario', async () => {
    const l = await crearLugarDirecto();
    const admin = await crearAdmin();
    const user = await crearUsuario();
    const res = await api().put(`/api/lugares/${l.id}`).set(admin.auth).send({ ...lugarBase, ciudad: 'Aguas Calientes' });
    expect(res.status).toBe(200);
    expect(res.body.ciudad).toBe('Aguas Calientes');
    expect((await api().put(`/api/lugares/${l.id}`).set(user.auth).send(lugarBase)).status).toBe(403);
  });

  it('PUT sin ubicación la elimina', async () => {
    const l = await crearLugarDirecto();
    const admin = await crearAdmin();
    const { ubicacion: _u, ...sinUbicacion } = lugarBase;
    const res = await api().put(`/api/lugares/${l.id}`).set(admin.auth).send(sinUbicacion);
    expect(res.status).toBe(200);
    expect(res.body.ubicacion).toBeUndefined();
  });

  it('DELETE devuelve 204 y lo quita de favoritos', async () => {
    const l = await crearLugarDirecto();
    const admin = await crearAdmin();
    const user = await crearUsuario();
    await api().put(`/api/usuarios/me/favoritos/${l.id}`).set(user.auth);
    const res = await api().delete(`/api/lugares/${l.id}`).set(admin.auth);
    expect(res.status).toBe(204);
    expect((await api().get(`/api/lugares/${l.id}`)).status).toBe(404);
    const u = await Usuario.findById(user.usuario.id);
    expect(u?.favoritos).toHaveLength(0);
  });
});
