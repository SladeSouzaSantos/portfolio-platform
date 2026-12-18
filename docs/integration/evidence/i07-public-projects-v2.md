# I-07 · Projetos públicos v2 em TEST

A V8 cria uma tabela de valores aprovados por projeto e uma view de leitura com barreira de segurança. Ela começa vazia. A view combina o ID e o nome já publicados com os valores aprovados e aplica `portfolio_published` antes de retornar a projeção. A conta `knowledge_studio_reader` continua sem leitura dos campos internos. O v2 precisa de `SELECT` exclusivamente na view após autorização. Um link de repositório exige código público e correspondência com a URL vigente do catálogo. [Privilégios em views PostgreSQL](https://www.postgresql.org/docs/18/rules-privileges.html).

## Homologação

- PostgreSQL e Knowledge descartáveis, com TLS e catálogo sintético. A [fixture v2](../../../tests/integration/knowledge-studio-v2-fixture.sql) complementa a fixture do catálogo. A [sonda HTTPS](../../../tests/integration/knowledge-public-project-details.mjs) verifica autorização de campos, pesquisa, filtros, ordenação, totais, paginação, detalhe e negativas. A retirada sintética removeu o registro de v1 e v2 e tornou o detalhe indisponível.
- Playwright pelo Next em TEST. A tabela e o inspetor consultaram o contrato real, incluindo filtro por natureza e tecnologia, ordenação, paginação, detalhes e foco após Escape. Em viewport mobile com tema escuro, a atualização refletiu a retirada sem cache.
- Regressão de 52 testes Java e 107 testes BFF. TypeScript, ESLint em `src` e `tests`, build de produção, barreira server-side e inspeção de artefatos públicos passaram.
- Após a transferência dos cinco arquivos homologados para `pos-ia`, a instância original respondeu via HTTPS com os mesmos 28 pares aprovados no v1. A última página no BFF retornou três registros em páginas de cinco e `Cache-Control: no-store`. O v2 retornou 404 no Knowledge e no BFF, e a tentativa anônima na rota administrativa retornou 401. A consulta somente leitura confirmou a V7 aplicada, a V8 pendente e os 28 projetos publicados.
- Os processos, a rede e o banco descartáveis do ensaio foram encerrados. A rotina local permanece com as três aplicações Java e `yarn dev`.

## Revisão antes de ativar DEV

1. Revisar o JSON privado, confirmando por par de ID e nome os valores adicionais autorizados. A revisão abrange descrições, natureza, tipo de aplicação, nomes de tecnologias e links candidatos. Selecionar somente valores aprovados. Cada campo sem aprovação fica vazio na projeção.
2. Em janela aprovada, confirmar a V7, revalidar os pares, aplicar a V8 e inserir somente os valores exatos aprovados. Conceder ao leitor `SELECT` em `public.public_project_projection` e comprovar em leitura que ele continua sem acesso à tabela de aprovação e às colunas internas.
3. Configurar `knowledge.public-project-details.enabled=true` na aplicação original e habilitar `BFF_KNOWLEDGE_PUBLIC_PROJECT_DETAILS_DEV_ENABLED=true` no ambiente local após a validação HTTPS. Conservar `BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED=true` e `BFF_INTEGRATION_ENABLED=false`. A rotina continua com os três backends e `yarn dev`.
4. Para suspender o v2, desligar os dois opt-ins da projeção enriquecida. Para retirar uma aprovação de campo, revogar seu valor na tabela de projeção. Retirar o registro da publicação o remove de v1, v2 e detalhe. Uma republicação usa os valores ainda aprovados no momento em que o registro voltar a ficar visível.
