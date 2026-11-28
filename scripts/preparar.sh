#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p secrets
chmod 700 secrets
if [[ ! -f .env ]]; then cp .env.example .env; fi
if [[ ! -s secrets/db_password.txt ]]; then openssl rand -hex 28 > secrets/db_password.txt; fi
if [[ ! -s secrets/jwt_secret.txt ]]; then openssl rand -hex 48 > secrets/jwt_secret.txt; fi
if [[ ! -s secrets/demo_password.txt ]]; then openssl rand -base64 21 | tr -d '\n' > secrets/demo_password.txt; printf '\n' >> secrets/demo_password.txt; fi
if command -v ssh-keygen >/dev/null 2>&1; then
  if [[ ! -f secrets/id_ed25519_lms ]]; then
    ssh-keygen -q -t ed25519 -N '' -f secrets/id_ed25519_lms -C 'lms-semestral-local'
  fi
  cp secrets/id_ed25519_lms.pub secrets/authorized_keys
  chmod 600 secrets/id_ed25519_lms secrets/authorized_keys
  chmod 644 secrets/id_ed25519_lms.pub
else
  # No impedimos ejecutar la app: el bastión SSH es un perfil opcional.
  touch secrets/authorized_keys
  echo 'AVISO: para activar el bastión instala openssh-client y repite bash scripts/preparar.sh'
fi
chmod 600 secrets/db_password.txt secrets/jwt_secret.txt secrets/demo_password.txt secrets/authorized_keys
printf '\n✅ Secretos locales preparados. No se subirán al repositorio.\n'
printf 'Cuentas de prueba: estudiante@lms.local, docente@lms.local, admin@lms.local\n'
printf 'Para ver TU contraseña de demostración: cat secrets/demo_password.txt\n'
printf 'Para arrancar: docker compose -f compose.yml up -d --build\n'
