#!/usr/bin/env bash
# Checks the built images against the local services: migrates and seeds a new, empty database,
# starts the API and the worker, waits for both health checks, then removes what it made. Run from
# the repository root after `npm run db:up` and building both images (apps/api/Dockerfile). CI runs
# it on every pull request. It never touches the `clento` database.
set -euo pipefail

NETWORK="${CLENTO_NETWORK:-clento_default}"
DB=clento_image_check
ENV_FILE=apps/api/.env.example
URL="postgresql://clento:clento_local@postgres:5432/$DB"

# In the compose network the services have names, and both Redis instances listen on 6379.
settings=(
  --network "$NETWORK" --env-file "$ENV_FILE"
  -e "DATABASE_URL=$URL"
  -e CACHE_REDIS_URL=redis://redis-cache:6379
  -e QUEUE_REDIS_URL=redis://redis-queue:6379
)
sql() {
  docker run --rm --network "$NETWORK" postgres:17-alpine \
    psql -q -v ON_ERROR_STOP=1 "postgresql://clento:clento_local@postgres:5432/postgres" -c "$1"
}
cleanup() {
  local status=$?
  if [ "$status" -ne 0 ]; then
    for name in clento-check-api clento-check-worker; do
      echo "--- logs: $name"
      docker logs --tail 50 "$name" 2>&1 || true
    done
  fi
  docker rm -f clento-check-api clento-check-worker >/dev/null 2>&1 || true
  sql "DROP DATABASE IF EXISTS $DB WITH (FORCE)" || true
  exit "$status"
}
trap cleanup EXIT

wait_for() {
  local what=$1
  shift
  for _ in $(seq 1 30); do
    if "$@" >/dev/null 2>&1; then
      echo "ok: $what"
      return 0
    fi
    sleep 1
  done
  echo "failed: $what" >&2
  return 1
}

sql "DROP DATABASE IF EXISTS $DB WITH (FORCE)"
sql "CREATE DATABASE $DB"
docker run --rm "${settings[@]}" clento-api-migrate
# Also proves the image has the compiled password hashing package.
docker run --rm "${settings[@]}" clento-api node dist/seed.js

docker run -d --name clento-check-api "${settings[@]}" clento-api >/dev/null
docker run -d --name clento-check-worker "${settings[@]}" clento-api node dist/worker.js >/dev/null

wait_for 'API reaches PostgreSQL and both Redis instances' docker exec clento-check-api \
  node -e "fetch('http://127.0.0.1:3001/health/ready').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
wait_for 'worker heartbeat' docker exec clento-check-worker node dist/worker-health.js
