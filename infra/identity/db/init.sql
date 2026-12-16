-- Only run by the official entrypoint against a new, dedicated cluster.
\getenv db POSTGRES_DB
\getenv app LAB_ROLE
BEGIN;
SELECT format('CREATE ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD %L',
              :'app', pg_read_file('/run/lab/app-password')) \gexec
REVOKE ALL ON DATABASE :"db" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"db" TO :"app";
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO :"app";
SELECT :'app' = 'keycloak' AS is_idp \gset
\if :is_idp
  GRANT CREATE ON SCHEMA public TO keycloak;
\else
  -- No migration login or BFF schema in I-03.2.
  CREATE ROLE session_migrator NOLOGIN;
  GRANT USAGE, CREATE ON SCHEMA public TO session_migrator;
  ALTER DEFAULT PRIVILEGES FOR ROLE session_migrator IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO sessions;
  ALTER DEFAULT PRIVILEGES FOR ROLE session_migrator IN SCHEMA public
    GRANT USAGE ON SEQUENCES TO sessions;
\endif
COMMIT;
