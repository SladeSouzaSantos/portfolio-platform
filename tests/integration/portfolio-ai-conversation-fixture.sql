\set ON_ERROR_STOP on
DO $$ BEGIN
    IF current_database() <> 'studio_catalog'
       OR NOT EXISTS (SELECT 1 FROM professional_profiles WHERE id='studio-test')
       OR EXISTS (SELECT 1 FROM projects WHERE id NOT LIKE 'studio-test-%') THEN
        RAISE EXCEPTION 'Disposable Studio catalog with synthetic projects required';
    END IF;
END $$;

BEGIN;
UPDATE projects SET name='Ponte' WHERE id='studio-test-02';
UPDATE projects SET name='Azimute', technical_summary='PRIVATE_I10_CANARY' WHERE id='studio-test-04';
UPDATE projects SET name='Farol' WHERE id='studio-test-05';
UPDATE project_public_details SET summary='O projeto Ponte acompanha o GPS de ônibus urbanos para estimar a chegada ao ponto.', technologies=ARRAY['Java','PostgreSQL']
WHERE project_id='studio-test-02';
UPDATE project_public_details SET summary='O projeto Azimute monitora o nível do rio e alerta bairros sobre alagamentos e transbordamentos.', technologies=ARRAY['MQTT','PostGIS']
WHERE project_id='studio-test-04';
UPDATE project_public_details SET summary='O projeto Farol controla empréstimo e devolução de livros em uma biblioteca.', technologies=ARRAY['OpenSearch','TypeScript']
WHERE project_id='studio-test-05';
UPDATE projects SET functional_summary='PRIVATE_I10_CANARY' WHERE id='studio-test-01';
COMMIT;
