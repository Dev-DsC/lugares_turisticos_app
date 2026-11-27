import { describe, expect, it } from 'vitest';
import { api, crearAdmin, crearLugarDirecto, crearUsuario } from './helpers';

describe('Reseñas', () => {
  it('crea (201), segunda del mismo usuario 409, y recalcula promedio/total', async () => {
    const l = await crearLugarDirecto();
    const a = await crearUsuario();
    const b = await crearUsuario();
    const r1 = await api().post(`/api/lugares/${l.id}/comentarios`).set(a.auth).send({ texto: 'Muy bueno', puntuacion: 5 });
    expect(r1.status).toBe(201);
    expect(r1.body.totalValoraciones).toBe(1);
    expect(r1.body.valoracionPromedio).toBe(5);

    const dup = await api().post(`/api/lugares/${l.id}/comentarios`).set(a.auth).send({ texto: 'Otra vez', puntuacion: 1 });
    expect(dup.status).toBe(409);
    expect(dup.body.mensaje).toBe('Ya has reseñado este lugar');

    const r2 = await api().post(`/api/lugares/${l.id}/comentarios`).set(b.auth).send({ texto: 'Normal', puntuacion: 2 });
    expect(r2.status).toBe(201);
    expect(r2.body.totalValoraciones).toBe(2);
    expect(r2.body.valoracionPromedio).toBe(3.5);
    // más reciente primero
    expect(r2.body.comentarios.map((c: { texto: string }) => c.texto)).toEqual(['Normal', 'Muy bueno']);
  });

  it('promedio con un decimal', async () => {
    const l = await crearLugarDirecto();
    for (const p of [5, 4, 4]) {
      const u = await crearUsuario();
      await api().post(`/api/lugares/${l.id}/comentarios`).set(u.auth).send({ texto: 'ok', puntuacion: p });
    }
    const res = await api().get(`/api/lugares/${l.id}`);
    expect(res.body.valoracionPromedio).toBe(4.3);
    expect(res.body.totalValoraciones).toBe(3);
  });

  it('valida texto y puntuación (400)', async () => {
    const l = await crearLugarDirecto();
    const { auth } = await crearUsuario();
    for (const body of [{ texto: '', puntuacion: 3 }, { texto: 'x', puntuacion: 0 }, { texto: 'x', puntuacion: 3.5 }, { texto: 'x', puntuacion: 6 }]) {
      expect((await api().post(`/api/lugares/${l.id}/comentarios`).set(auth).send(body)).status).toBe(400);
    }
  });

  it('401 sin token', async () => {
    const l = await crearLugarDirecto();
    expect((await api().post(`/api/lugares/${l.id}/comentarios`).send({ texto: 'x', puntuacion: 3 })).status).toBe(401);
  });

  it('el dueño edita (200) y se recalcula; otro usuario recibe 403', async () => {
    const l = await crearLugarDirecto();
    const dueno = await crearUsuario();
    const otro = await crearUsuario();
    const creada = await api().post(`/api/lugares/${l.id}/comentarios`).set(dueno.auth).send({ texto: 'Bien', puntuacion: 3 });
    const cid = creada.body.comentarios[0]._id;

    const ok = await api().put(`/api/lugares/${l.id}/comentarios/${cid}`).set(dueno.auth).send({ texto: 'Mejor aún', puntuacion: 5 });
    expect(ok.status).toBe(200);
    expect(ok.body.valoracionPromedio).toBe(5);
    expect(ok.body.comentarios[0].texto).toBe('Mejor aún');
    expect(ok.body.comentarios[0].fechaEdicion).toBeTruthy();

    const prohibido = await api().put(`/api/lugares/${l.id}/comentarios/${cid}`).set(otro.auth).send({ texto: 'Hack', puntuacion: 1 });
    expect(prohibido.status).toBe(403);
    expect((await api().delete(`/api/lugares/${l.id}/comentarios/${cid}`).set(otro.auth)).status).toBe(403);
  });

  it('el admin puede borrar reseñas ajenas (200) y el promedio vuelve a 0', async () => {
    const l = await crearLugarDirecto();
    const user = await crearUsuario();
    const admin = await crearAdmin();
    const creada = await api().post(`/api/lugares/${l.id}/comentarios`).set(user.auth).send({ texto: 'Bien', puntuacion: 4 });
    const cid = creada.body.comentarios[0]._id;
    const res = await api().delete(`/api/lugares/${l.id}/comentarios/${cid}`).set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.comentarios).toEqual([]);
    expect(res.body.totalValoraciones).toBe(0);
    expect(res.body.valoracionPromedio).toBe(0);
  });

  it('404 si la reseña no existe', async () => {
    const l = await crearLugarDirecto();
    const { auth } = await crearUsuario();
    const res = await api().delete(`/api/lugares/${l.id}/comentarios/64b7f0f2f2f2f2f2f2f2f2f2`).set(auth);
    expect(res.status).toBe(404);
  });
});
