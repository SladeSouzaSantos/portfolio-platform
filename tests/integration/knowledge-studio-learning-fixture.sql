\set ON_ERROR_STOP on
SELECT current_database() = 'studio_catalog' AS studio_fixture_database \gset
\if :studio_fixture_database
\else
  \echo 'A fixture de aprendizagem exige o banco descartável studio_catalog.'
  \quit
\endif

BEGIN;
GRANT SELECT ON public.public_course_projection, public.public_competency_projection TO knowledge_studio_reader;

INSERT INTO course_providers (id,name,normalized_name) VALUES ('learning-provider','Plataforma sintética','plataforma sintetica');
INSERT INTO course_tracks (id,profile_id,name,focus) VALUES
 ('learning-track','studio-test','Trilha de integração','INTERNAL_FOCUS'),
 ('learning-withheld','studio-test','SECRET_TRACK','INTERNAL_FOCUS');
INSERT INTO courses (id,profile_id,provider_id,source_document_id,title,status,verification,evidence_visibility,hours)
SELECT 'course-test-'||i,'studio-test','learning-provider','studio-test',
       CASE WHEN i=1 THEN 'Análise de integração' ELSE 'Curso sintético '||i END,
       CASE WHEN i=2 THEN 'in_progress' ELSE 'completed' END,
       CASE WHEN i=2 THEN 'owner_confirmed' ELSE 'document_verified' END,
       CASE WHEN i IN (1,5) THEN 'public' ELSE 'private' END, 10+i
FROM generate_series(1,8) i;

INSERT INTO course_track_items (id,course_id,track_id) VALUES
 ('learning-track-link-1','course-test-1','learning-track'),
 ('learning-track-link-2','course-test-2','learning-track'),
 ('learning-hidden-link','course-test-1','learning-withheld');

INSERT INTO course_public_details (course_id,published,title,provider,status,hours,completed_on,certificate_title,evidence_label,evidence_url,track_names)
SELECT id,i<7,title,'Plataforma sintética',status,hours,
       CASE WHEN i=1 THEN DATE '2024-05-06' END,
       CASE WHEN i=1 THEN 'Certificação sintética aprovada' WHEN i=3 THEN 'SECRET_CERTIFICATE' END,
       CASE WHEN i=1 THEN 'Comprovante aprovado' WHEN i=3 THEN 'SECRET_EVIDENCE' WHEN i=5 THEN 'Comprovante sem link público' END,
       CASE WHEN i=1 THEN 'https://public.example.org/cert' WHEN i=3 THEN 'https://public.example.org/private'
            WHEN i=5 THEN 'https://localhost/internal' END,
       ARRAY['Trilha de integração','UNLINKED_TRACK']
FROM courses CROSS JOIN generate_series(1,7) i WHERE id='course-test-'||i;

INSERT INTO skills (id,name,normalized_name,catalogued)
SELECT 'learning-skill-'||i,'Competência sintética '||i,'competencia sintetica '||i,i=7 FROM generate_series(1,7) i;
INSERT INTO course_skills (id,course_id,skill_id,basis)
SELECT 'learning-skill-relation-'||i,'course-test-'|| i,'learning-skill-'||i,'course_topic'
FROM generate_series(1,5) i;
INSERT INTO course_skills (id,course_id,skill_id,basis)
VALUES ('learning-unpublished-skill','course-test-8','learning-skill-1','course_topic');
INSERT INTO education_skills (id,education_id,skill_id,basis)
VALUES ('learning-education-skill','edu-test-2','learning-skill-1','education_competency');

INSERT INTO technologies (id,name,normalized_name) VALUES
 ('learning-tech','Tecnologia de integração','tecnologia de integracao'),
 ('learning-tech-2','Linguagem sintética','linguagem sintetica');
INSERT INTO project_technologies (id,project_id,technology_id,declared_kind,usage,evidence_level)
VALUES ('learning-project-tech-1','studio-test-02','learning-tech','framework','implemented','verified'),
 ('learning-project-tech-2','studio-test-01','learning-tech','framework','implemented','verified');
INSERT INTO experience_technologies (id,experience_id,technology_id,declared_kind,usage,evidence_level)
VALUES ('learning-experience-tech-1','exp-test-1','learning-tech','framework','documented','declared'),
 ('learning-experience-tech-2','exp-test-2','learning-tech-2','language','implemented','verified');

INSERT INTO competency_public_details (profile_id,skill_id,published,name)
SELECT 'studio-test',id,true,name FROM skills WHERE id LIKE 'learning-skill-%';
INSERT INTO competency_public_details (profile_id,technology_id,published,name,category)
VALUES ('studio-test','learning-tech',true,'Tecnologia de integração','framework'),
 ('studio-test','learning-tech-2',false,'Linguagem sintética','language');

INSERT INTO competency_public_context (competency_id,target_type,target_id,basis)
SELECT 'skill-learning-skill-'||i,'courses','course-test-'||i,'study' FROM generate_series(1,4) i;
INSERT INTO competency_public_context (competency_id,target_type,target_id,basis) VALUES
 ('skill-learning-skill-1','courses','course-test-8','study'),
 ('skill-learning-skill-1','education','edu-test-2','study'),
 ('technology-learning-tech','projects','studio-test-02','practice'),
 ('technology-learning-tech','projects','studio-test-01','practice'),
 ('technology-learning-tech','experiences','exp-test-1','declared'),
 ('technology-learning-tech','experiences','exp-test-1','professional');
COMMIT;
