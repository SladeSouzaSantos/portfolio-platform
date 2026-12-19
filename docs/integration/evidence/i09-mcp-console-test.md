# I-09 · Descoberta e inspeção do catálogo MCP em TEST

## Revisões e ambiente

Portfolio Platform `dev` a partir de `1f46b93`. MCP Portfolio Server `pos-ia@3ded6b0c47ce73e4b146046f135e1c695b75728d`, empacotado com Maven offline em cópia descartável. Knowledge Service `pos-ia@101ade3` e Portfolio AI `pos-ia@b2bb933` permaneceram disponíveis em DEV, com seus dois PostgreSQL saudáveis.

O laboratório executou o Java e uma cópia descartável do Next.js em portas efêmeras de loopback. O Java usou o perfil TEST e um destino Knowledge sem serviço. A cópia do Next reutilizou o mesmo handler, adapter e interface, com sessão e falhas injetadas por uma fixture de TEST. A configuração local do produto e suas credenciais ficaram fora do laboratório. O endpoint DEV respondeu 404. Nenhuma Tool foi executada e nenhum banco foi modificado.

## Wire e apresentação

- `server/discover` confirmou a revisão `2026-07-28`. A implementação usa Streamable HTTP por POST, sem sessão protocolar, com metadados por requisição. O Quarkus também anunciou o endpoint SSE legado no log de inicialização. Este recorte usa apenas o endpoint Streamable HTTP, com suporte a JSON e a respostas SSE correlacionadas. JSON foi observado na cópia Java e SSE foi exercitado com fixture. [Especificação de transporte MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http).
- O BFF retornou os 17 nomes, descrições e schemas de entrada idênticos aos objetos de `tools/list`. O [inventário do contrato](../contracts/mcp-server.md#inventário-das-17-tools) enumera as Tools. Dez têm um parâmetro obrigatório e sete têm schema de objeto sem campos. Apenas `findProjectsByCategory.category` e `findEducationsByStatus.status` têm `enum` anunciado. `calculateExperienceDuration.area` descreve valores permitidos em texto. Nenhuma Tool da revisão anuncia `title`, `outputSchema` ou `annotations`.
- O Playwright conferiu os 17 schemas exibidos pelo Console e zero requisições do navegador fora da origem. Verificou a navegação para a descoberta e o retorno ao Playground demonstrativo. Lista, contagem, busca, filtro por presença de parâmetros, ordenação, foco por teclado e ausência de rolagem horizontal e de controles de execução passaram em desktop de 1440 px e mobile de 390 px, com temas claro e escuro e movimento reduzido em mobile.
- Sessão ausente, inválida ou expirada retornou 401, falta de permissão 403, resposta inválida 502, indisponibilidade 503 e timeout 504. Catálogo vazio de fixture retornou 200. A interface removeu os dados na expiração, recuperou o catálogo após atualização autorizada e exibiu mensagens pt-BR sem detalhes brutos. POST no catálogo, seleção de método via query e tentativa de acesso a rota de execução retornaram 405, 400 e 404.

## Regressão e qualidade

- As sete listagens Java/BFF e 323 detalhes públicos foram confrontados com o Dashboard. Resultados em DEV: 28 projetos, 4 experiências, 9 formações, 130 cursos concluídos, 6 trilhas, 106 competências, 87 tecnologias e 467 relações públicas. Fontes, documentos e cursos com título de certificação publicado totalizaram zero. Fontes e documentos permanecem vazios por decisão de privacidade.
- O snapshot consultado pela interface interna correspondeu ao manifesto ativo de 392 documentos e 545 chunks. A sonda verificou também os certificados e 14 respostas de negação no Knowledge. O manifesto vetorial foi consultado somente em leitura, sem inferência, ingestão ou reindexação.
- 131 testes BFF passaram, incluindo sete do catálogo MCP, integridade de JSON e mensagens por código. TypeScript, ESLint de `src tests scripts`, build Next.js, teste de fronteira server-only, inspeção de 26 JS, 7 HTML e 34 RSC públicos e `git diff --check` passaram. A compilação offline do Java fixado preparou a instância do ensaio. O backend não teve alterações de código.

## Gate para DEV

Keycloak é a direção aprovada. Better Auth continua candidata. Falta comprovar OIDC e PKCE com biblioteca mantida, armazenamento e revogação da sessão server-side no PostgreSQL de sessão, integração com Login e Logout e revalidação das capacidades compartilhadas. O MCP em DEV ainda não está homologado para acesso administrativo autenticado a partir do BFF.

O próximo recorte proposto é provar em TEST somente `mcp.discover` com dois atores, um com a capacidade e outro sem. Exigir HTTPS validado e autorização no Quarkus para a audiência exclusiva `mcp-api`, com `mcp-console` e role `tool-discoverer` conforme a [matriz de identidade](../identity-i03.md#rbac-por-operação). Homologar o mecanismo de delegação, expiração, Logout, revogação, acesso cruzado e negação de `tools/call` antes de liberar a descoberta em DEV. A execução de negócio continua sujeita a aprovação própria.
