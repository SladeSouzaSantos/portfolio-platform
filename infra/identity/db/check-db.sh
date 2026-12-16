#!/bin/bash
set -euo pipefail
export PGSSLMODE=verify-full PGSSLROOTCERT=/run/secrets/ca
export PGHOST=127.0.0.1 PGUSER="$LAB_ROLE" PGDATABASE="$POSTGRES_DB"
export PGPASSWORD="$(< /run/secrets/app-password)"
psql -XAtq -v ON_ERROR_STOP=1 -c 'SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()' | grep -qx t
