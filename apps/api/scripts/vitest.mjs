/**
 * Starts Vitest. On Windows, Vitest loads two copies of its runner when the working directory
 * has a lower-case drive letter (`c:\...`, as some editors and terminals report it), and every
 * test file then fails with "Cannot read properties of undefined (reading 'config')". This runs
 * Vitest from the same folder with an upper-case drive letter. On macOS and Linux it only starts
 * Vitest.
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const require = createRequire(join(cwd, 'package.json'));
const bin = join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs');

const result = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], {
  cwd,
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
