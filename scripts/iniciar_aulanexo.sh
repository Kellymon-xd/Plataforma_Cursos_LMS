#!/bin/bash
set -e

cd "$(dirname "$0")/.."

echo "========== VALIDANDO CONFIGURACION =========="

docker compose \
  -f compose.yml \
  -f compose.ssh-interno.yml \
  --profile seguridad \
  --profile monitoreo \
  config --quiet

echo "========== INICIANDO AULANEXO =========="

docker compose \
  -f compose.yml \
  -f compose.ssh-interno.yml \
  --profile seguridad \
  --profile monitoreo \
  up -d --build

echo "========== ESTADO DE LOS SERVICIOS =========="

docker compose \
  -f compose.yml \
  -f compose.ssh-interno.yml \
  --profile seguridad \
  --profile monitoreo \
  ps

echo "========== ACCESO A AULANEXO =========="
echo "Web: http://127.0.0.1:18090"
echo "SSH: 127.0.0.1:18222"
