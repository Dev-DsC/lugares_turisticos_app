import 'dotenv/config';
import { z } from 'zod';

const esquema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27018/lugares_turisticos'),
  MONGODB_URI_TEST: z.string().min(1).default('mongodb://127.0.0.1:27018/lugares_test'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((v) =>
      v
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
    ),
  TRUST_PROXY: z
    .string()
    .default('false')
    .transform((v) => ['true', '1', 'yes'].includes(v.trim().toLowerCase())),
  ADMIN_NOMBRE: z.string().default('Administrador'),
  ADMIN_EMAIL: z.string().default('admin@lugares.test'),
  ADMIN_PASSWORD: z.string().default('Admin12345!'),
  DEMO_NOMBRE: z.string().default('Usuario Demo'),
  DEMO_EMAIL: z.string().default('demo@lugares.test'),
  DEMO_PASSWORD: z.string().default('Demo12345!'),
});

const resultado = esquema.safeParse(process.env);
if (!resultado.success) {
  const problemas = resultado.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  console.error(`Configuración de entorno inválida:\n${problemas}`);
  process.exit(1);
}

export const env = resultado.data;
export const esTest = env.NODE_ENV === 'test';
export const mongoUri = esTest ? env.MONGODB_URI_TEST : env.MONGODB_URI;
