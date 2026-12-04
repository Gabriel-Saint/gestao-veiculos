import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import { defineConfig } from 'vitest/config';

// Testes de integração: rodam contra o banco gestao_veiculos_test (nunca o de desenvolvimento).
const envFile = '.env.test';
if (!existsSync(envFile)) {
  throw new Error(
    'Crie apps/api/.env.test a partir de .env.test.example antes de rodar test:e2e:db',
  );
}
const env = parse(readFileSync(envFile));
if (!env.DATABASE_URL?.includes('_test')) {
  throw new Error('DATABASE_URL do .env.test precisa apontar para um banco *_test');
}

// O global setup (migrations + limpeza) roda neste processo e lê o mesmo .env.test.
Object.assign(process.env, env);

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.db-e2e-spec.ts'],
    env,
    globalSetup: ['./test/global-setup.db.ts'],
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
