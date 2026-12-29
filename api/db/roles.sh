#!/bin/sh
# Runs once, when the database is made. One user owns the schema and runs migrations. The app gets the other one.
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -v owner_password="$DATABASE_OWNER_PASSWORD" -v app_password="$DATABASE_PASSWORD" <<'SQL'
create role nimantran_owner login password :'owner_password';
create role nimantran_app login password :'app_password';
alter database nimantran owner to nimantran_owner;
SQL
