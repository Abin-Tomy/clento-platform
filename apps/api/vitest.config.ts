import { defineConfig } from 'vitest/config';

// Unit tests (src/**/*.spec.ts) and end-to-end tests of the HTTP app and the worker
// (test/**/*.spec.ts, for example test/auth). Neither needs a database or Redis: those are
// replaced with fakes (test/fakes). Tests against a real PostgreSQL and Redis are in
// test/integration and vitest.integration.config.ts.
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
    exclude: ['test/integration/**', '**/node_modules/**'],
    setupFiles: ['reflect-metadata'],
    environment: 'node',
  },
});
