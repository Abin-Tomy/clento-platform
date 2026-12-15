import { defineConfig } from 'vitest/config';

// Unit tests (src/**/*.spec.ts) and end-to-end tests of the HTTP app and the worker
// (test/*.spec.ts). Neither needs a database or Redis: those are replaced with fakes.
// Tests against a real PostgreSQL are in vitest.integration.config.ts.
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts', 'test/*.spec.ts'],
    setupFiles: ['reflect-metadata'],
    environment: 'node',
  },
});
