import { createApp } from './app';
import { env } from './config/env';
import { connectDB, disconnectDB } from './db';

async function main(): Promise<void> {
  await connectDB();
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`API escuchando en http://localhost:${env.PORT}/api`);
  });

  let cerrando = false;
  const apagar = (senal: string) => {
    if (cerrando) return;
    cerrando = true;
    console.log(`${senal} recibida, cerrando...`);
    const forzado = setTimeout(() => process.exit(1), 10000);
    forzado.unref();
    server.close(() => {
      disconnectDB()
        .catch((err) => console.error(err))
        .finally(() => process.exit(0));
    });
  };
  process.on('SIGINT', () => apagar('SIGINT'));
  process.on('SIGTERM', () => apagar('SIGTERM'));
}

main().catch((err) => {
  console.error('No se pudo iniciar el servidor:', err);
  process.exit(1);
});
