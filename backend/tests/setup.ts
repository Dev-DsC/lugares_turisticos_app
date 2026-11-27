import { afterAll, beforeAll, beforeEach } from 'vitest';
import { connectDB, disconnectDB } from '../src/db';
import { Lugar } from '../src/models/lugar.model';
import { Usuario } from '../src/models/usuario.model';

beforeAll(async () => {
  await connectDB();
  // Garantiza que los índices (único con collation) existen antes de probar duplicados
  await Promise.all([Lugar.init(), Usuario.init()]);
});

beforeEach(async () => {
  await Promise.all([Lugar.deleteMany({}), Usuario.deleteMany({})]);
});

afterAll(async () => {
  await disconnectDB();
});
