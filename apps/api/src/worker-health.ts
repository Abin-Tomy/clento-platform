/**
 * ECS health check command for the worker service: `node dist/worker-health.js`.
 * Exits 0 while the worker's heartbeat file is fresh, 1 otherwise. Reads only the two heartbeat
 * settings, so it runs even when other variables are missing.
 */
import { statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const file = process.env.WORKER_HEARTBEAT_FILE?.trim() || join(tmpdir(), 'clento-worker-heartbeat');
const intervalMs = Number(process.env.WORKER_HEARTBEAT_INTERVAL_MS) || 10_000;
// Three missed beats mean the worker is stuck.
const maxAgeMs = intervalMs * 3;

try {
  const ageMs = Date.now() - statSync(file).mtimeMs;
  process.exit(ageMs <= maxAgeMs ? 0 : 1);
} catch {
  process.exit(1);
}
