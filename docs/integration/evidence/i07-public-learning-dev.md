# I-07 · Ativação de Cursos e Competências em DEV

As revisões da ativação são `dev@725eaab` no Portfolio Platform, com a implementação de `04d00c7`, e `pos-ia@d561ac9` no Knowledge Service. A homologação sintética continua registrada em [evidência de TEST](i07-public-learning-test.md).

| Verificação | Resultado |
| --- | --- |
| Publicação | Java e BFF compararam os 323 detalhes com a lista aprovada. Foram publicados 130 cursos concluídos, 6 trilhas, 106 competências, 87 tecnologias e 467 relações. Os campos de data, título de certificação e evidência de curso ficaram vazios. |
| Backup e Flyway | O backup custom passou no índice do `pg_restore` e foi restaurado em PostgreSQL descartável sem rede. O Flyway aplicou somente a V10 após a confirmação direta. As assinaturas das 39 tabelas anteriores conferiram após a restauração, a publicação e a republicação. [Documentação do pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html) |
| Privilégios | O papel `knowledge_studio_reader` recebeu apenas `SELECT` sobre `public.public_course_projection` e `public.public_competency_projection` e usou sessão TLS. A leitura das origens e das tabelas de aprovação e a escrita nas views continuaram negadas. A sonda HTTPS também rejeitou a conexão sem a CA. |
| Interface | O Playwright comparou as páginas das duas abas com o BFF e verificou busca, filtros, ordenação, carga horária autorizada, detalhes, navegação por relação, carregamento, vazio, recuperação após erro, retorno de foco e atualização. O ensaio cobriu desktop claro e mobile escuro. |
| Retirada e republicação | O total caiu de 130 para 129 após a retirada autorizada. Java e BFF devolveram 404 sem cache no detalhe, e o vínculo deixou de aparecer na competência associada. A atualização do Playwright refletiu os dois estados. A republicação restaurou o detalhe, o vínculo, os 130 cursos e as 467 relações. |
| Regressão de DEV | O BFF e o Playwright confirmaram 28 projetos, 4 experiências e 9 formações com detalhes acessíveis. O MCP anunciou 17 Tools e `listProjects` leu os 28 projetos. O snapshot entregue à identidade do Portfolio AI conferiu com o manifesto vetorial ativo, com 392 documentos e 545 chunks. As sondas foram somente leitura. |
| Validações independentes | 52 testes Java em PostgreSQL descartável com seed sintético, 116 testes BFF, TypeScript, ESLint em `src` e `tests`, fronteira server-side e integridade dos cinco catálogos JSON passaram. O build Next.js e a inspeção de 23 arquivos JavaScript, 6 HTML e 29 RSC passaram. |

O Knowledge original atende na 8084 com HTTPS. A configuração local usa `%consolidated.knowledge.public-learning.enabled=true` e `BFF_KNOWLEDGE_PUBLIC_LEARNING_DEV_ENABLED=true`, com `BFF_INTEGRATION_ENABLED=false`. O backup, a lista revisada e as evidências com dados reais permanecem em diretório privado ignorado pelo Git.

Para suspender a exposição, desligue primeiro o opt-in do BFF e depois o opt-in local do Knowledge. Essa reversão conserva a V10 e a projeção aprovada. A restauração integral do banco exige decisão própria para preservar alterações legítimas posteriores ao backup.
