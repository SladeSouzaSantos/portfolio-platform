\set ON_ERROR_STOP on
SELECT current_database() = 'studio_catalog' AS disposable \gset
\if :disposable
\else
  \quit 3
\endif

BEGIN;
INSERT INTO source_documents(id,source_path,sha256,content_base64)
SELECT 'document-origin-'||n,CASE WHEN n=7 THEN 'admin/synthetic/snapshot.json' ELSE 'synthetic/restricted-'||n END,
       repeat('a',64),'PRIVATE_FIXTURE_BYTES'
FROM generate_series(1,8) n;

INSERT INTO studio_document_approval(id,source_document_id,approved_source_sha256,published,title,summary,classification) VALUES
 ('document-test-guide','studio-test',repeat('0',64),true,'Guia técnico sintético','Resumo autorizado sobre a navegação.','documentation'),
 ('document-test-1','document-origin-1',repeat('a',64),true,'Caderno sintético',NULL,'documentation'),
 ('document-test-2','document-origin-2',repeat('a',64),true,'Descrição sintética',NULL,'reference'),
 ('document-test-3','document-origin-3',repeat('a',64),true,'Glossário sintético',NULL,'reference'),
 ('document-test-4','document-origin-4',repeat('a',64),true,'Manual sintético',NULL,'documentation'),
 ('document-test-5','document-origin-5',repeat('a',64),true,'Referência sintética',NULL,'reference'),
 ('document-test-stale','document-origin-6',repeat('b',64),true,'PRIVATE_FIXTURE_STALE',NULL,'documentation'),
 ('document-test-admin','document-origin-7',repeat('a',64),true,'PRIVATE_FIXTURE_ADMIN',NULL,'documentation');
INSERT INTO studio_document_approval(id,source_document_id,approved_source_sha256,title,classification)
 VALUES ('document-test-withheld','document-origin-8',repeat('a',64),'PRIVATE_FIXTURE_WITHHELD','reference');

INSERT INTO studio_document_relation_approval VALUES
 ('document-test-guide','projects','studio-test-02'),
 ('document-test-guide','projects','studio-test-01'),
 ('document-test-guide','experiences','exp-test-1'),
 ('document-test-guide','education','edu-test-2'),
 ('document-test-guide','courses','course-test-1'),
 ('document-test-1','projects','studio-test-02');
GRANT SELECT ON public.public_studio_document_projection TO knowledge_studio_reader;
COMMIT;
