import { describe, expect, it } from 'vitest';
import { api, crearLugarDirecto, crearUsuario } from './helpers';

describe('Favoritos', () => {
  it('PUT y DELETE son idempotentes y GET lista resúmenes', async () => {
    const l = await crearLugarDirecto();
    const { auth } = await crearUsuario();

    const p1 = await api().put(`/api/usuarios/me/favoritos/${l.id}`).set(auth);
    const p2 = await api().put(`/api/usuarios/me/favoritos/${l.id}`).set(auth);
    expect(p1.status).toBe(200);
    expect(p1.body.favoritos).toEqual([l.id]);
    expect(p2.body.favoritos).toEqual([l.id]);

    const lista = await api().get('/api/usuarios/me/favoritos').set(auth);
    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0]).toMatchObject({ _id: l.id, nombre: 'Machu Picchu' });
    expect(lista.body[0].comentarios).toBeUndefined();

    const me = await api().get('/api/auth/me').set(auth);
    expect(me.body.usuario.favoritos).toEqual([l.id]);

    const d1 = await api().delete(`/api/usuarios/me/favoritos/${l.id}`).set(auth);
    const d2 = await api().delete(`/api/usuarios/me/favoritos/${l.id}`).set(auth);
    expect(d1.body.favoritos).toEqual([]);
    expect(d2.status).toBe(200);
    expect(d2.body.favoritos).toEqual([]);
  });

  it('404 al añadir un lugar inexistente, 400 con id inválido, 401 sin token', async () => {
    const { auth } = await crearUsuario();
    expect((await api().put('/api/usuarios/me/favoritos/64b7f0f2f2f2f2f2f2f2f2f2').set(auth)).status).toBe(404);
    expect((await api().put('/api/usuarios/me/favoritos/xyz').set(auth)).status).toBe(400);
    expect((await api().get('/api/usuarios/me/favoritos')).status).toBe(401);
  });
});

describe('Aplicación', () => {
  it('GET /api/salud', async () => {
    const res = await api().get('/api/salud');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ estado: 'ok', db: 'conectada' });
  });

  it('cabeceras de helmet presentes y sin x-powered-by', async () => {
    const res = await api().get('/api/salud');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toBeTruthy();
    expect(res.headers['content-security-policy']).toBeTruthy();
  });

  it('JSON malformado devuelve 400 JSON', async () => {
    const res = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toEqual({ mensaje: 'JSON mal formado' });
  });

  it('cuerpo mayor de 10 KB se rechaza', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'a@b.com', password: 'x'.repeat(20000) });
    expect(res.status).toBe(413);
  });

  it('ruta desconocida devuelve 404 JSON', async () => {
    const res = await api().get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body.mensaje).toBeTruthy();
  });

  it('CORS: permite origen de la lista y no refleja otros', async () => {
    const ok = await api().get('/api/salud').set('Origin', 'http://localhost:8100');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:8100');
    const mal = await api().get('/api/salud').set('Origin', 'http://evil.example');
    expect(mal.headers['access-control-allow-origin']).toBeUndefined();
  });
});
