# 13 — Integration Testing Engineering

## Objetivo e referências

Defina testes que comprovem contratos, isolamento e comportamento observável, seguindo as instruções [11](11-backend-integration-engineering.md) e [12](12-security-and-authentication-engineering.md). Consulte o [inventário fixado](../../integration/README.md), o [plano de ambientes](../../integration/environments-and-testing.md) e os requisitos UI/UX por produto. Não confundir inspeção estática, teste mockado, evidência histórica e integração executada nesta tarefa.

## Planejamento seguro

1. Registre commits, versões, perfil, dados e dependências de cada execução. Não substituir `pos-ia` por outra branch nem modificar backends para fazer um teste passar.
2. Classifique a operação como leitura, inferência com custo/memória, escrita administrativa, migração ou alteração de índice. Um POST MCP de consulta não é autorização para executar mutações arbitrárias. Teste chamado de "read-only" pode ainda ter opções de inferência e dependências iniciadas com escrita no índice.
3. Trate TEST como contexto temporário de testes automatizados. Comece por mocks e fixtures sintéticas. Quando o teste precisar de serviços reais, use recursos isolados e descartáveis destinados à execução e descarte-os ao terminar. Preserve DEV para desenvolvimento e homologação funcional e PROD para produção. Nunca execute testes destrutivos, CRUD, reconciliação, Flyway ou PGVector sobre dados persistentes de DEV ou PROD.
4. Inspecione scripts antes de executá-los. Flags como `--reconcile`, smoke com LLM, indisponibilidade intencional e testes de banco exigem seu escopo específico; não os executar na Fase 0 documental.
5. Preserve datasets, métricas e resultados existentes. RAGAS está fora do escopo por decisão de produto. Smoke HTTP e aprovação de juiz não comprovam qualidade semântica.
6. Registre no [acompanhamento de tarefas](../../integration/TASKS.md) o estado e as validações após cada subtarefa significativa. Vincule as evidências, anote bloqueios e preserve o próximo passo de retomada.

## Camadas de teste para implementação futura

| Camada | Evidência necessária |
|---|---|
| Parsers e adapters BFF | DTO válido/inválido, campos extras, enum desconhecido, datas parciais, `null`, zero, falso, resposta vazia e limite de tamanho |
| Fronteiras HTTP | Métodos/Content-Type, limites, CSRF, sessão, capacidades, IDOR, redirecionamentos, timeout, correlação e minimização |
| Provider contracts Java | Resources, DTOs e Problem Details; versão/conflitos, referências e auditoria; executar suítes existentes somente em ambiente apropriado |
| MCP wire | Revisão e headers/body compatíveis, `server/discover`, `tools/list`, schema real, cursor, JSON/SSE, ID JSON-RPC, erro de protocolo versus `isError` versus `found=false` |
| Conversação | 4.000 unidades UTF-16, branco, 400/413/502/503/500, propriedade de sessão, concorrência, reset, chegada tardia e abort sem falso cancelamento |
| Catálogo e RAG | Hashes, geração, reutilização/remoção de chunks, rollback, falha de startup e revogação; não usar total fixo de seed como contrato universal |
| E2E da plataforma | Quatro rotas, UI pública/admin, teclado, foco, temas, mobile/tablet/desktop, movimento reduzido e preservação das timelines existentes |

## Cenários obrigatórios

- Público recebe somente seu recorte em listas, detalhes, busca, totalizadores e relações. Objetos privados não vazam por erro, prefetch, cache, histórico ou HTML/RSC.
- Administrador autorizado funciona nas duas superfícies; visitante não executa administração ou Tools do Console. 403 por uma ação não encerra automaticamente toda a sessão. Logout/expiração invalidam requisições antigas e conteúdo restrito.
- Paginação começa em zero no serviço, respeita tamanho e total. Não filtrar uma página e alegar resultado global. Verificar concorrência entre páginas e registros removidos, sem total fictício.
- PUT/DELETE com `version` desatualizada geram conflito; importados/protegidos e referências preservam integridade. Resposta perdida é resultado desconhecido, não convite a replay automático.
- Falha do Knowledge mantém MCP alcançável, mas a Tool retorna erro explícito, nunca sucesso vazio/zero. Recuperação respeita o circuit breaker; não esconder incompatibilidade de DTO como ausência de dados.
- Na baseline MCP `2026-07-28`, não aceitar sessão persistente/handshake legado silenciosamente. Testar ambos Content-Types e não interpretar cada bloco textual como um objeto único agregado.
- RAG desatualizado e memória anterior não comprovam revogação. Capturar evidência separada de catálogo alterado, snapshot projetado e geração indexada; nenhuma afirmação de sincronização sem contrato de status.
- Conteúdo malicioso em resposta, fonte ou Tool permanece texto inerte. Sem exfiltração para URL, imagem ou analytics.

## Internacionalização e contratos

- Valide offline a leitura UTF-8 e a estrutura dos catálogos JSON de runtime. Verifique se cada chave referenciada tem tradução utilizável em cada idioma suportado, inicialmente pt-BR. Cubra acessos dinâmicos com conjuntos explícitos de códigos e confira referências estáticas com TypeScript.
- Teste códigos conhecidos, futuros, malformados e herdados. Comprove que a apresentação usa a mensagem genérica do catálogo em caso desconhecido, sem ecoar entradas ou exceções, e que o contrato serializado permanece independente do idioma.
- Verifique que mensagens de integração e autenticação não expõem credenciais, causas internas, URLs ou dados privados e que o cancelamento local não é apresentado como confirmação remota.

## Execução e relatório

Execute checks proporcionais à mudança. Alteração documental exige links locais, referências/SHA, consistência dos inventários, ausência de segredos e `git diff --check`; não repetir build/browser de UI intacta como se validasse contratos de backend. Quando código for integrado, executar `yarn tsc --noEmit`, `yarn eslint .`, `yarn build` e testes de contratos/E2E pertinentes.

Para Java, os comandos e pré-requisitos são os dos READMEs nas revisões fixadas. Contagens históricas de testes não são resultado novo; confirme skips e o isolamento do teste de banco. Não instalar ferramentas/dependências automaticamente.

Armazene relatórios sem dados brutos, com cenário, resultado, perfil, referências, limitações e checks executados. Grave somente evidências visuais sem conteúdo privado. Não sobrescrever evidência histórica nem declarar produção aprovada com base em mocks, build ou smoke. Atualize o backlog com falhas reproduzíveis e critérios de aceite verificáveis.
