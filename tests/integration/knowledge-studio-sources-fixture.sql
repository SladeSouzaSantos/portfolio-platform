\set ON_ERROR_STOP on
SELECT current_database() = 'studio_catalog' AS disposable \gset
\if :disposable
\else
  \quit 3
\endif

BEGIN;
INSERT INTO project_evidence(id,project_id,source_key,type,url,path,note) VALUES
 ('source-test-code','studio-test-04','source-test-code','source_code','https://public.example.org/code',NULL,'PRIVATE_FIXTURE_NOTE'),
 ('source-test-guide','studio-test-02','source-test-guide','documentation','https://public.example.org/guide',NULL,'PRIVATE_FIXTURE_NOTE'),
 ('source-test-config','studio-test-02','source-test-config','configuration','https://public.example.org/config',NULL,NULL),
 ('source-test-private','studio-test-02','source-test-private','source_code','https://public.example.org/do-not-publish',NULL,NULL),
 ('source-test-file','studio-test-04','source-test-file','documentation','https://public.example.org/file','C:/private/report.pdf',NULL),
 ('source-test-query','studio-test-04','source-test-query','documentation','https://public.example.org/file?token=PRIVATE_FIXTURE_TOKEN',NULL,NULL),
 ('source-test-withheld','studio-test-04','source-test-withheld','documentation','https://public.example.org/withheld',NULL,NULL),
 ('source-test-hidden','studio-test-01','source-test-hidden','documentation','https://public.example.org/hidden',NULL,NULL);
INSERT INTO experience_evidence(id,experience_id,source_key,type,url) VALUES
 ('source-test-declaration','exp-test-1','source-test-declaration','portfolio_record',NULL),
 ('source-test-reference','exp-test-1','source-test-reference','documentation','https://public.example.org/reference');
INSERT INTO project_technology_evidence(id,project_id,claim_id,evidence_id)
 VALUES ('source-test-tech','studio-test-02','learning-project-tech-1','source-test-guide');

INSERT INTO studio_source_approval(id,project_evidence_id,published,origin_type,title,summary,public_url) VALUES
 ('source-test-code','source-test-code',true,'source_code','Código sintético',NULL,'https://public.example.org/code'),
 ('source-test-guide','source-test-guide',true,'documentation','Guia técnico sintético','Descrição autorizada da referência.','https://public.example.org/guide'),
 ('source-test-config','source-test-config',true,'configuration','Configuração sintética',NULL,'https://public.example.org/nonmatching'),
 ('source-test-private','source-test-private',true,'source_code','PRIVATE_FIXTURE_CODE',NULL,NULL),
 ('source-test-file','source-test-file',true,'documentation','PRIVATE_FIXTURE_FILE',NULL,NULL),
 ('source-test-query','source-test-query',true,'documentation','PRIVATE_FIXTURE_QUERY',NULL,NULL),
 ('source-test-withheld','source-test-withheld',false,'documentation','PRIVATE_FIXTURE_WITHHELD',NULL,NULL),
 ('source-test-hidden','source-test-hidden',true,'documentation','PRIVATE_FIXTURE_PARENT',NULL,NULL);
INSERT INTO studio_source_approval(id,experience_evidence_id,published,origin_type,title,public_url) VALUES
 ('source-test-declaration','source-test-declaration',true,'portfolio_record','Declaração sintética',NULL),
 ('source-test-reference','source-test-reference',true,'documentation','Referência profissional sintética',NULL);
INSERT INTO studio_source_approval(id,course_id,published,origin_type,title,public_url) VALUES
 ('source-test-course','course-test-1',true,'course_evidence','Certificado sintético','https://public.example.org/cert'),
 ('source-test-course-withheld','course-test-3',true,'course_evidence','PRIVATE_FIXTURE_CERTIFICATE',NULL);
INSERT INTO studio_source_relation_approval VALUES
 ('source-test-guide','projects','studio-test-02'),
 ('source-test-guide','competencies','technology-learning-tech'),
 ('source-test-guide','experiences','exp-test-1'),
 ('source-test-guide','competencies','skill-learning-application'),
 ('source-test-declaration','experiences','exp-test-1'),
 ('source-test-course','courses','course-test-1');
GRANT SELECT ON public.public_studio_source_projection TO knowledge_studio_reader;
COMMIT;
