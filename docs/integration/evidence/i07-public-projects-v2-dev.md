# I-07 · Ativação dos Projetos públicos v2 em DEV

A manutenção usou o Portfolio Platform `dev@ddaace1` e o Knowledge Service `pos-ia@85b8409`. A aprovação cobriu os valores da lista privada para os 28 pares de ID e nome já publicados. O backup, as cópias das configurações locais e a lista permanecem em diretórios ignorados com acesso restrito.

| Verificação | Resultado |
| --- | --- |
| Backup e integridade | Arquivo custom validado com `pg_restore --list` e restaurado em PostgreSQL 18.7 descartável, sem rede. As assinaturas por conteúdo das 36 tabelas de negócio coincidiram entre o original e o clone, e permaneceram iguais após a V8 e a publicação dos valores. |
| Flyway e projeção | Flyway aplicou e validou somente a V8. Os 28 registros da projeção coincidiram campo a campo com a aprovação. Links de repositório exigem código público e correspondência com a URL vigente. |
| Acesso ao banco e às APIs | O pool público usou uma sessão TLS de `knowledge_studio_reader`. A única concessão nova foi `SELECT` em `public.public_project_projection`. Foram verificadas a ausência de acesso à tabela de aprovação, a ausência de leitura de colunas privadas, a ausência de escrita e 14 negativas de autorização preexistentes. |
| API pública e interface | O BFF comparou as seis páginas e os 28 detalhes completos à projeção aprovada, com `no-store`. Playwright confirmou os 28 registros sem duplicidade, busca, filtros por natureza e tecnologia, ordenação, descrições, links, paginação, detalhe, atualização e retorno de foco. A interface foi exercitada em desktop claro e mobile escuro. |
| Consumidores internos | O MCP descobriu 17 Tools e `listProjects` retornou os 28 projetos. O snapshot entregue com a identidade do Portfolio AI conferiu com o manifesto vetorial em hash global, hashes individuais e revisão do pipeline, com 392 documentos e 545 chunks. O ensaio usou leitura, sem inferência, reindexação ou geração de embeddings. |
| Testes offline | 107 testes BFF aprovados. A retirada de publicação continua comprovada com [dados sintéticos em TEST](i07-public-projects-v2.md). |

O Knowledge original continua na porta 8084 com HTTPS. Os dois serviços consumidores e os dois PostgreSQL permaneceram em execução. O clone de restauração foi removido. A configuração persistente local do Knowledge fica em `config/application.properties` com `%consolidated.knowledge.public-project-details.enabled=true`. O `.env.local` habilita `BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED=true` e `BFF_KNOWLEDGE_PUBLIC_PROJECT_DETAILS_DEV_ENABLED=true`, com `BFF_INTEGRATION_ENABLED=false`.

Para suspender o v2, desligue primeiro o opt-in do BFF e depois o opt-in local do Knowledge. Confira então a lista v1 com os 28 projetos. A suspensão conserva a V8 e as aprovações gravadas. Para retirar um valor específico, remova sua aprovação na projeção e valide o detalhe. Para retirar o projeto inteiro, use a política de publicação com autorização específica.
