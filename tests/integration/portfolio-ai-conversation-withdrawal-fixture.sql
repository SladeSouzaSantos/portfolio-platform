\set ON_ERROR_STOP on

BEGIN;
DO $$ BEGIN
    IF current_database() <> 'studio_catalog'
       OR NOT EXISTS (SELECT 1 FROM professional_profiles WHERE id='studio-test')
       OR NOT EXISTS (SELECT 1 FROM projects WHERE id='studio-test-02' AND portfolio_published)
       OR EXISTS (SELECT 1 FROM projects WHERE id NOT LIKE 'studio-test-%') THEN
        RAISE EXCEPTION 'Disposable Studio catalog with synthetic projects required';
    END IF;
END $$;

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY trial_unpublish ON public.projects TO i10_catalog_mutator
    USING (id='studio-test-02') WITH CHECK (id='studio-test-02');
CREATE POLICY trial_catalog_read ON public.projects FOR SELECT TO knowledge_studio_reader
    USING (portfolio_published);
GRANT CONNECT ON DATABASE studio_catalog TO i10_catalog_mutator;
GRANT SELECT (id,portfolio_published), UPDATE (portfolio_published) ON public.projects TO i10_catalog_mutator;
GRANT SELECT (id,name,portfolio_published) ON public.projects TO knowledge_studio_reader;
COMMIT;

\connect i10_session_test

BEGIN;
DO $$ BEGIN
    IF current_database() <> 'i10_session_test'
       OR NOT EXISTS (SELECT 1 FROM public_session.snapshot WHERE singleton AND revision=1)
       OR EXISTS (SELECT 1 FROM public_session.visitors) THEN
        RAISE EXCEPTION 'Fresh disposable conversation database required';
    END IF;
END $$;

GRANT CONNECT ON DATABASE i10_session_test TO i10_session_mirror;
GRANT USAGE ON SCHEMA public_session TO i10_session_mirror;
GRANT SELECT (singleton,revision), UPDATE (revision) ON public_session.snapshot TO i10_session_mirror;
COMMIT;
