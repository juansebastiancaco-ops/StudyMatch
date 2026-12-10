#!/bin/sh
set -e

# Inicializa el esquema y los datos de ejemplo cuando DB_INIT=true.
# Los scripts son idempotentes (CREATE TABLE IF NOT EXISTS / INSERT IGNORE),
# por lo que es seguro dejarlo activo en cada arranque.
if [ "${DB_INIT:-false}" = "true" ]; then
  HOST="${DB_HOST:-localhost}"
  PORT="${DB_PORT:-3306}"
  NAME="${DB_NAME:-studymatch}"
  USER="${DB_USER:-studymatch}"
  PASS="${DB_PASSWORD:-studymatch}"

  echo "==> Esperando a la base de datos ${HOST}:${PORT}..."
  i=0
  until mariadb-admin ping -h "$HOST" -P "$PORT" -u "$USER" -p"$PASS" --silent >/dev/null 2>&1; do
    i=$((i + 1))
    if [ "$i" -ge 60 ]; then
      echo "ERROR: la base de datos no respondio a tiempo." >&2
      exit 1
    fi
    sleep 2
  done

  echo "==> Aplicando esquema..."
  mariadb -h "$HOST" -P "$PORT" -u "$USER" -p"$PASS" "$NAME" < /app/sql/schema.sql
  echo "==> Cargando datos de ejemplo..."
  mariadb -h "$HOST" -P "$PORT" -u "$USER" -p"$PASS" "$NAME" < /app/sql/seed.sql
  echo "==> Base de datos lista."
fi

exec "$@"
