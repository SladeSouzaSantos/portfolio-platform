#!/bin/bash
set -euo pipefail
case "$LAB_ROLE:$POSTGRES_DB" in
  keycloak:keycloak_dev|keycloak:keycloak_test|sessions:sessions_dev|sessions:sessions_test) ;;
  *) exit 1 ;;
esac

# Docker Desktop bind mounts do not preserve PostgreSQL's required key mode.
install -o postgres -g postgres -m 0600 /run/secrets/server.key /run/lab/server.key
install -o postgres -g postgres -m 0600 /run/secrets/app-password /run/lab/app-password
cat > /run/lab/pg_hba.conf <<EOF
local all postgres peer
hostssl $POSTGRES_DB $LAB_ROLE all scram-sha-256
EOF
install -m 0644 /lab/init.sql /docker-entrypoint-initdb.d/identity.sql
exec docker-entrypoint.sh postgres \
  -c hba_file=/run/lab/pg_hba.conf \
  -c ssl=on -c ssl_min_protocol_version=TLSv1.2 \
  -c ssl_cert_file=/run/secrets/server.crt \
  -c ssl_key_file=/run/lab/server.key \
  -c password_encryption=scram-sha-256
