import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 30000,
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'secreto-de-pruebas-solo-para-tests-0123456789',
      JWT_EXPIRES_IN: '1h',
      CORS_ORIGINS: 'http://localhost:8100',
      TRUST_PROXY: 'false',
      MONGODB_URI_TEST: process.env.MONGODB_URI_TEST ?? 'mongodb://127.0.0.1:27018/lugares_test',
    },
  },
});
