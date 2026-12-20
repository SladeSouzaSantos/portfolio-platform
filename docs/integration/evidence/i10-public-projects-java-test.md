# I-10 · Projetos públicos pelo MCP em TEST

Referências `55a338e` do Platform, `3ded6b0` do MCP, `b2bb933` do Portfolio AI e `101ade3` do Knowledge. Java 25, Quarkus 3.40.1.1 no MCP e no AI, Quarkus 4.0.1 no Knowledge, Quarkiverse MCP 2.0.1 e cliente LangChain4j MCP 1.19.3-beta29. Builds Maven offline com os artefatos do cache. [Servidores nomeados no Quarkiverse](https://docs.quarkiverse.io/quarkus-mcp-server/2.0.x/guides-multiple-servers.html).

## Componentes e limites do ensaio

- O MCP Java real usa um servidor nomeado na mesma JVM, no perfil exclusivo `public-project-test`. A guarda mTLS vincula o certificado verificado às superfícies `/mcp-public` ou `/mcp`. A Tool pública nunca escolhe destino, método ou credencial. O perfil padrão foi empacotado e respondeu 404 em `/mcp-public` no loopback.
- O Knowledge Java real usou projeções v1/v2 intactas, PostgreSQL descartável com TLS e SCRAM, dados sintéticos, V1 e V3–V8 já existentes e papel de leitura dedicado. A checagem confirmou SELECT na view de detalhes e ausência de SELECT na tabela inteira de projetos. A conexão JDBC ficou em `verify-full`. Sem migrations novas, Flyway de startup ou bancos persistentes.
- A prova de tool calling executa o código Java do Portfolio AI como teste direcionado, usando o `ChatModel` do LangChain4j com decisão e resposta determinísticas e o cliente Streamable HTTP real. A pressão sobre o agente é limitada a uma única Tool e uma etapa de resposta com ferramentas ausentes. O runtime interno completo ficou fora do ensaio. A tentativa inicial com `AiServices` selecionou a fábrica Quarkus e exigiu inicialização de CDI e geração do serviço. O perfil de TEST usa a API de chat e o cliente MCP diretamente, sem forçar o agente interno a subir.
- O adapter I-05.3 e a interface da etapa anterior continuam como fronteira futura. O incremento não conecta o chat do Next a este perfil ou ao endpoint existente. O ensaio demonstra os serviços de dados e a passagem pelo cliente Java com modelo simulado, separadamente do fluxo de navegação e de uma futura inferência real.

## Matriz

| Controle | Resultado |
|---|---|
| Listagem pública | `listPublicProjects` usa o v1, página zero e tamanho fixo de 20. O modelo determinístico recebeu os IDs e nomes aprovados e o total da página pública |
| Detalhe público | `getPublicProjectDetails` usa o v2 e devolve só ID, nome, resumo e tecnologias aprovadas. O teste confirmou o caso de código privado com registro publicado, sem links nem descrição técnica |
| Registro inexistente ou não publicado | O mesmo `found=false`, com `data=null`. A origem respondeu um problema JSON com `RESOURCE_NOT_FOUND`, que exigiu tratar o meio `application/problem+json` explicitamente |
| Identidade e superfícies | Sem certificado falhou na conexão. As 13 negativas HTTPS incluíram certificado sem concessão, cruzamento de superfícies, método MCP proibido, Tool interna, origem de navegador, SSE legado, query e argumentos inválidos |
| Segregação no modelo | O cliente público exigiu catálogo exato. O modelo não recebeu Tools internas e a decisão fora da allowlist foi recusada |
| Compatibilidade interna | O cliente Streamable HTTP com outro certificado descobriu as 17 Tools internas. O fluxo público recusou esse catálogo como fonte |
| Retirada | O total da projeção caiu de seis para cinco. A consulta seguinte omitiu `studio-test-02` e o detalhe tornou-se indistinguível de um ID inexistente. Knowledge real e MCP real |
| Erros da origem | Payload inválido, demora acima do prazo REST e HTTP 503 produziram erro de Tool sem eco do canário privado. As três chamadas foram observadas na origem HTTPS simulada, uma por cenário. Cada erro chegou antes de 3,5 s |

A suíte JUnit passou em duas verificações iniciais, uma da retirada e uma que reúne as três falhas. A fase de falhas ficou desabilitada durante as consultas ao Knowledge real. A sonda HTTP também aprovou as negativas e a recusa sem credencial. O MCP e o Knowledge foram compilados em TEST e a cópia do pacote padrão do MCP iniciou com a rota pública ausente.

## Reprodução da matriz

Criar cópias em TEST dos três checkouts. Usar as [fixtures de projetos](../../../tests/integration/knowledge-studio-v2-fixture.sql) no PostgreSQL descartável, conforme o [procedimento de DEV/TEST](../knowledge-studio-dev.md). A [configuração do Knowledge](../../../tests/fixtures/portfolio-ai-public-knowledge.properties.in) é modelo para a cópia. Usar o perfil MCP de TEST e material efêmero no loopback. Os parâmetros do ensaio ficam em variáveis `PUBLIC_PROJECT_TEST_*`. Os Java Services nunca usam as configurações de DEV nessa montagem.

- No Platform, executar `node tests/integration/portfolio-ai-public-mcp-test.mjs` com `PUBLIC_PROJECT_TEST_MCP_ORIGIN` e `PUBLIC_PROJECT_TEST_TLS` apontando ao material de TEST. O script usa os certificados `public`, `internal` e `observer`.
- Na cópia do Portfolio AI, executar `mvn -o -C -Dtest=PublicProjectLookupTest test` com `PUBLIC_PROJECT_TEST_RUN=true`, a origem e o diretório TLS, incluindo os PKCS12 `public.p12`, `internal.p12`, `trust.p12` e a senha efêmera por `PUBLIC_PROJECT_TEST_STORE_PASSWORD`. A fase de retirada usa `PUBLIC_PROJECT_TEST_WITHDRAWN=true` após atualizar o projeto sintético no banco exclusivo do ensaio.
- A fase de falhas usa a [origem HTTPS sintética](../../../tests/fixtures/portfolio-ai-public-mcp-fault-source.mjs) no lugar do Knowledge descartável, com `PUBLIC_PROJECT_TEST_FAULTS=true` e seleção do método `PublicProjectLookupTest#failuresStayErrorsAndNeverReturnTheUpstreamBody`.

## Pendências

Aprovar identidade e configuração operacional do consumidor público, a fronteira conversacional autenticada, sessão anônima, expiração e limpeza de memória, prazo cumulativo e quotas distribuídas. O [plano de RAG público](../portfolio-ai-public-rag-plan.md) cobre versionamento, proveniência e retirada. O manifesto interno de 392 documentos e 545 chunks segue como referência anteriormente conferida. Este ensaio não consultou ou alterou o índice, não ativou Keycloak e mantém G-01, I-09, DEV e PROD no estado anterior.
