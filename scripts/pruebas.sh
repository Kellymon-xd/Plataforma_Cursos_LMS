#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
BASE="http://127.0.0.1:${LMS_HTTP_PORT:-18090}"
if [[ -f .env ]]; then
  # Solo leemos el puerto configurado por el equipo, sin exponer secretos.
  port=$(sed -n 's/^LMS_HTTP_PORT=//p' .env | tail -n 1)
  [[ "$port" =~ ^[0-9]+$ ]] && BASE="http://127.0.0.1:${port}"
fi
printf '\n[1] NGINX proxy: '
curl --fail --silent --show-error "$BASE/nginx-health"
printf '\n[2] API y PostgreSQL: '
curl --fail --silent --show-error "$BASE/api/health"
printf '\n[3] Frontend HTTP: '
curl --silent --output /dev/null --write-out '%{http_code}\n' "$BASE/"
printf '\n[4] Contenedores:\n'
docker compose -f compose.yml ps
printf '\nPruebas básicas finalizadas.\n'
