import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // integração com banco real roda à parte: npm run test:e2e:db
    exclude: ['**/node_modules/**', '**/*.db-e2e-spec.ts'],
  },
});
