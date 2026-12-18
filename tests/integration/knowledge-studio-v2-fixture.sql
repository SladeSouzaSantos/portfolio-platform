\set ON_ERROR_STOP on
SELECT current_database() = 'studio_catalog' AS studio_fixture_database \gset
\if :studio_fixture_database
\else
  \echo 'A fixture V2 exige o banco descartável studio_catalog.'
  \quit
\endif

BEGIN;
GRANT SELECT ON public.public_project_projection TO knowledge_studio_reader;
INSERT INTO public.project_public_details
(project_id, summary, technical_summary, nature, application_type, technologies, repository_url, demo_url)
VALUES
('studio-test-01', 'WITHHELD-only', 'WITHHELD-detail', 'professional', 'Backend', ARRAY['Hidden'], NULL, NULL),
('studio-test-02', 'Integração auditável', 'Detalhe técnico sintético', 'study', 'Aplicação web', ARRAY['Java','PostgreSQL'],
 'https://example.invalid/private', 'https://demo.example.org/project'),
('studio-test-03', 'WITHHELD-only', 'WITHHELD-detail', 'personal', 'Backend', ARRAY['Hidden'], NULL, NULL),
('studio-test-04', 'Integração de dados', 'Detalhe público quatro', 'professional', 'API', ARRAY['Java'],
 'https://example.invalid/private', NULL),
('studio-test-05', 'Interface de catálogo', 'Detalhe público cinco', 'personal', 'Aplicação web', ARRAY['TypeScript'], NULL, NULL);
COMMIT;
