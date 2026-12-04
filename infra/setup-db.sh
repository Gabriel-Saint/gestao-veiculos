#!/usr/bin/env bash
# Cria usuário e bancos do projeto dentro do container Postgres que já existe.
# Uso: ./infra/setup-db.sh <container> [superusuario]
set -euo pipefail
CONTAINER="${1:?informe o nome do container Postgres (docker ps --filter ancestor=postgres)}"
SUPERUSER="${2:-postgres}"
psql() { docker exec -i "$CONTAINER" psql -U "$SUPERUSER" -v ON_ERROR_STOP=1 -c "$1"; }
psql "DO \$\$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'gestao') THEN CREATE USER gestao WITH PASSWORD 'gestao' CREATEDB; END IF; END \$\$;"
for db in gestao_veiculos gestao_veiculos_test; do
  docker exec -i "$CONTAINER" psql -U "$SUPERUSER" -tc "SELECT 1 FROM pg_database WHERE datname = '$db'" | grep -q 1 \
    || psql "CREATE DATABASE $db OWNER gestao;"
done
echo "Bancos prontos."
