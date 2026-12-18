\set ON_ERROR_STOP on
SELECT current_database() = 'studio_catalog' AS studio_fixture_database \gset
\if :studio_fixture_database
\else
  \echo 'A fixture de trajetória exige o banco descartável studio_catalog.'
  \quit
\endif

BEGIN;
GRANT SELECT ON public.public_experience_projection, public.public_education_projection TO knowledge_studio_reader;

INSERT INTO experiences (id, profile_id, source_document_id, organization, role, start_month, end_month, current_as_of, source_path, sync_eligible)
SELECT 'exp-test-' || i, 'studio-test', 'studio-test', 'Organização ' || i,
       CASE WHEN i=1 THEN 'Pesquisa aplicada' ELSE 'Vínculo sintético ' || i END,
       DATE '2022-01-01', CASE WHEN i=1 THEN NULL ELSE DATE '2023-02-01' END,
       CASE WHEN i=1 THEN DATE '2024-03-12' END, 'INTERNAL_PATH', false
FROM generate_series(1,8) i;

INSERT INTO experience_public_details (experience_id,published,title,organization,start_month,end_month,current_as_of,areas,technologies,descriptions,project_ids)
SELECT id, i<7, role, organization, start_month, end_month, current_as_of,
       ARRAY[CASE WHEN i=7 THEN 'SECRET_AREA' WHEN i IN (1,2) THEN 'Pesquisa' ELSE 'Engenharia' END],
       ARRAY[CASE WHEN i=7 THEN 'SECRET_TECH' WHEN i IN (1,3) THEN 'Java' ELSE 'PostgreSQL' END],
       ARRAY[CASE WHEN i=1 THEN 'Análise de integração sintética' ELSE 'Responsabilidade sintética' END],
       CASE WHEN i=1 THEN ARRAY['studio-test-01','studio-test-02'] ELSE ARRAY[]::text[] END
FROM experiences CROSS JOIN generate_series(1,7) i WHERE id='exp-test-' || i;

INSERT INTO experience_projects (id,experience_id,project_id)
SELECT 'rel-' || p,'exp-test-1',p FROM unnest(ARRAY['studio-test-01','studio-test-02','studio-test-04']) t(p);

INSERT INTO educations (id,profile_id,source_document_id,title,level,institution,issuer,status,evidence_kind,completed_at,expected_window,status_detail)
SELECT 'edu-test-' || i, 'studio-test', 'studio-test',
       CASE WHEN i=2 THEN 'Formação em ciência' ELSE 'Curso sintético ' || i END,
       'Especialização', 'Instituto ' || i, 'INTERNAL_ISSUER',
       (ARRAY['completed','in_progress','pending_completion','interrupted','unknown','abandoned','planned','completed'])[i],
       'none', CASE WHEN i IN (1,2) THEN '2024-04' END,
       CASE WHEN i=2 THEN '2027' END, 'INTERNAL_DETAIL'
FROM generate_series(1,8) i;

INSERT INTO skills (id,name,normalized_name,catalogued)
VALUES ('studio-skill','Modelagem','modelagem',false), ('studio-withheld-skill','SECRET_SKILL','secret_skill',false);
INSERT INTO education_skills (id,education_id,skill_id,basis)
SELECT 'skill-' || i,'edu-test-' || i,'studio-skill','education_competency' FROM generate_series(1,8) i;
INSERT INTO education_skills (id,education_id,skill_id,basis)
VALUES ('withheld-skill','edu-test-2','studio-withheld-skill','curated_skill_index');

INSERT INTO education_public_details (education_id,published,title,institution,level,status,completed_at,expected_window,skills)
SELECT id, i<7, title, institution, level, status, CASE WHEN status='completed' THEN completed_at END,
       expected_window, ARRAY['Modelagem','Unlinked']
FROM educations CROSS JOIN generate_series(1,7) i WHERE id='edu-test-' || i;
COMMIT;
