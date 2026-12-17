\set ON_ERROR_STOP on
SELECT current_database() = 'studio_catalog' AS studio_fixture_database \gset
\if :studio_fixture_database
\else
  \echo 'A fixture exige o banco descartável studio_catalog.'
  \quit
\endif

\set reader_password `cat /fixture/reader.pass`
BEGIN;
CREATE ROLE studio_reader LOGIN PASSWORD :'reader_password';
REVOKE ALL ON DATABASE studio_catalog FROM PUBLIC;
GRANT CONNECT ON DATABASE studio_catalog TO studio_reader;
GRANT USAGE ON SCHEMA public TO studio_reader;
GRANT SELECT (id, name, portfolio_published) ON projects TO studio_reader;

INSERT INTO professional_profiles (id, display_name, summary)
VALUES ('studio-test', 'Perfil sintético', 'Fixture');

INSERT INTO source_documents (id, source_path, sha256, content_base64)
VALUES ('studio-test', 'synthetic/studio', repeat('0', 64), '');

INSERT INTO projects (id, profile_id, source_document_id, name, nature, role, visibility,
    application_type, functional_summary, technical_summary, repository_url, sync_eligible, portfolio_published)
SELECT 'studio-test-' || lpad(i::text, 2, '0'), 'studio-test', 'studio-test',
    'Projeto sintético ' || lpad(i::text, 2, '0'), 'personal', 'fixture',
    CASE WHEN i IN (2, 3) THEN 'private' ELSE 'public' END,
    'fixture', 'fixture', 'fixture', 'https://example.invalid/private', false, i NOT IN (1, 3)
FROM generate_series(1, 8) AS i;
COMMIT;
