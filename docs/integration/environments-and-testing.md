# Ambientes, resiliência e estratégia de testes

[Baseline fixada](README.md) e [instrução permanente 13](../instructions/system/13-integration-testing-engineering.md). Esta Fase 0 realizou somente inspeção de fontes/configurações/testes; não iniciou Java, containers, inferência, ingestão ou chamadas de negócio.

## Matriz de ambientes observada na Fase 0

A [fundação I-02](foundation-i02.md) acrescentou testes offline. A [topologia I-03.1](identity-lab-i03.md) descreve versões instaladas e propostas, redes, portas, bancos e TLS. A [matriz de identidade](identity-i03.md) define os ensaios futuros. Docker Compose foi aprovado para avaliação local. Nenhum ambiente de identidade está homologado.

| Camada | DEV | TEST | PROD / lacuna |
|---|---|---|---|
| Next.js | Next 16.5.1, React 19.3.1, Yarn 4.19.0; quatro rotas demonstrativas | Sem runner dedicado de integração/CI versionado; existem scripts históricos de protótipos | Hosting, sessão, rede privada, store e deadlines não definidos |
| Knowledge | Java 25/Quarkus 4.0.1; porta 8084/loopback. Catalog, Document e Admin habilitados no build DEV; Basic/usuários locais. Dev Services ou PostgreSQL persistente conforme arquivo externo | Porta 9084, PostgreSQL 18 via Dev Services isolado, seed e identidades de teste | Flags de APIs falsas por padrão, Basic/usuários locais desabilitados; datasource externo obrigatório. Não resolve só mudando URL do BFF |
| MCP | Java 25/Quarkus 3.40.1.1; porta 8083/loopback; `/mcp`, Inspector CORS local, logging de tráfego habilitado em DEV | Testes de Services/Tools com contratos remotos simulados; cenário distribuído exige ambiente próprio | Sem autenticação/autorização de produção; Catalog API do Knowledge necessária mas ausente no build PROD padrão |
| Portfolio AI | Java 25/Quarkus 3.40.1.1; porta 8081; inferência, Ollama, PGVector persistente e snapshot remoto | JUnit/reprompt + teste de banco vetorial com variáveis específicas; suíte HTTP distribuída separada | Não homologado como público; uma instância ativa; startup depende do snapshot habilitado e pode escrever no índice |

Não confundir `NODE_ENV` com os perfis Quarkus. Um `next build` de produção pode futuramente operar contra ambiente de integração autorizado, sem mudar o backend para PROD. A combinação de perfis precisa constar no relatório. Versões Java/Quarkus distintas são independentes; não fazer upgrade/unificação na integração do frontend.

O seed é didático e restrito a DEV/TEST. Reconciliações administrativas históricas não foram incorporadas ao seed; totais observados na instalação original não serão iguais aos de um banco novo. Não copiar dados reais ou executar scripts de reconciliação para forçar um teste. Migrations existentes não devem ser editadas/reaplicadas destrutivamente; Flyway clean está desabilitado no Knowledge.

`/q/health`/live/ready estão documentados no Knowledge (incluindo datasource). Não presumir os mesmos endpoints nos outros dois POMs. Um listener/live reload do Quarkus ativo não prova startup bem-sucedido ou geração RAG publicada.

## Configuração do BFF

A tabela registra a proposta da Fase 0. Em I-02, [a configuração local](foundation-i02.md) aceita somente DEV/TEST explícitos e mantém a integração desabilitada. O [exemplo](../../.env.example) lista os nomes implementados. As opções de identidade, habilitação por capacidade e PROD permanecem pendentes.

| Grupo | Configuração a decidir |
|---|---|
| Ativação | Modo integrado por módulo/capacidade, desligado até gates; seleção no servidor, sem URL de query que libere administração |
| Destinos | `KNOWLEDGE_SERVICE_BASE_URL`, `MCP_SERVER_URL`, `PORTFOLIO_AI_BASE_URL`, fixados por ambiente e allowlist |
| Identidade | Issuer/client/callback, segredo quando exigido, store de sessão, política de cookie/TTL e logout |
| Resiliência | Deadline por operação, limite de bytes, taxa/concorrência e orçamento de geração |
| Observabilidade | Identificador BFF e associação aos IDs upstream; sem payload/segredo |

Não criar `.env` real nem `NEXT_PUBLIC_*` para essas informações. Os nomes já existentes nos backends incluem `PORTFOLIO_KNOWLEDGE_URL`, `PORTFOLIO_MCP_URL`, configurações de vector DB, modelo e logging; não são automaticamente nomes ou segredos a reutilizar no BFF. Nenhum valor sensível foi transcrito.

Em containers/hosts separados, localhost do BFF não é o host dos serviços. Planejar DNS/egress privado/TLS e isolamento por ambiente antes da integração; não abrir bancos ou Admin API ao navegador para solucionar conectividade. Decisão de secret manager ou infraestrutura depende do ambiente escolhido.

## Deadlines e estados assíncronos

| Operação | Limites upstream observados | Budget inicial **proposto**, sujeito à medição |
|---|---|---|
| Leitura simples do catálogo | API local, sem SLO HTTP global declarado | 5s no BFF, erro recuperável seguro, sem resposta parcial silenciosa |
| Operação administrativa | Transação/locks; não há idempotency key observada | 10s; em resposta perdida, resultado desconhecido e reconciliação por leitura |
| Descoberta MCP | Requisições versionadas | 10s; incompatibilidade separada de desconexão |
| Execução MCP | Java gateway connect 1s/read 3s, retry 1×/200ms, circuito 5s; agregação pode atravessar várias páginas. Cliente MCP do agente limita Tool a 30s | 35s para chamada do Console, validar catálogo/tamanho e custo total |
| Chat | Inferência e embedding 360s por chamada, possíveis Tools/reprompts; nenhum deadline total demonstrado | Referência de produto de 120s; **não habilitar** antes de alinhar limite do Java/proxy/hosting e consequência para memória/custo |

I-02 usa os prazos propostos como valores locais para testes offline. Nenhum SLO foi aprovado. O limite de processamento deve caber nas margens medidas entre upstream, BFF, edge e navegador. Inferência e paginação agregadas precisam de orçamento global. Se o host não sustentar o tempo necessário, um contrato de job assíncrono exige evolução do backend.

Estados distintos: loading inicial, atualização com dado permitido anterior, empty confirmado, falha de validação, falha parcial, stale com evidência, indisponibilidade, timeout e resultado de execução desconhecido. Indicar demora sem porcentagem/etapas fictícias. Abortar uma requisição Java não é garantia de cancelamento do trabalho; em MCP 2026 a interrupção da resposta sinaliza cancelamento, mas a efetividade da Tool Java ainda precisa de teste. Nunca replay automático de chat/escrita ou execução ambígua.

## Suítes existentes inspecionadas

| Serviço | Fontes / cobertura | Evidência histórica, não executada agora |
|---|---|---|
| Knowledge | AdminVocabulary/Academic/Professional; CatalogSeed/AcademicStatistics; DocumentService/Fingerprint; ApiProblem/ProblemMapping/Health | README relata 50 testes; inclui 401/403, integridade, proteção de importados, versão, auditoria e hashes |
| MCP | ServiceAccess/Remote/Statistics; RepositoryAccessPolicy; ToolExecution; NoLocalKnowledge | README relata 37 testes; ausência versus indisponibilidade, total/IDs/paginação e redação de URLs |
| AI | Guardrails/reprompt, falhas de execução, snapshot/SyncPlan/RemoteIngestion e PgVectorIndexDatabase | README relata 46 testes; teste vetorial pode exigir banco isolado configurado e não pode ser assumido executado |
| Distribuída | `portfolio-ai/scripts/test_backend_e2e.py` + testes unitários do script | Histórico: 49 checks saudáveis e cenário de interrupção/recuperação; 17 schemas/Tools, comparação REST/MCP e hashes. Smoke de inferência é opcional e não equivale a RAGAS |
| Frontend | Scripts de Playwright em `ui-ux/prototypes/`, tsc/lint/build | Evidências históricas validam demos/UX, não acesso real ou contratos dos backends |

O script distribuído usa os endereços DEV e dados de catálogo reconciliado. Não basta executá-lo contra uma porta TEST ou seed limpo e impor o total histórico. Adaptar configuração/fixtures de teste em tarefa própria, preservando baseline. Maven `clean verify`, scripts de índice, ingestão e testes administrativos podem escrever em dados: não foram executados nesta fase.

## Plano de validação incremental

1. **Offline/contratos:** parsers de JSON/texto/Problem Details; validação por recurso; enums/campos desconhecidos, limites, datas parciais e Long; fixtures sintéticas sem dados privados. Assertions de branch/schema e regressão das incompatibilidades mock.
2. **Segurança BFF:** 401/403, CSRF, SSRF/redirects, IDOR, recorte público, cache/RSC/HTML, ownership de chat, múltiplas abas e respostas atrasadas após Logout; segredos ausentes de bundle/rede pública.
3. **TEST de provedores:** leitura/CRUD permitido com limpeza autorizada, concorrência por versão, vínculo de evidências, integridade de auditoria e construção PROD que não habilite API local acidentalmente.
4. **MCP wire:** descoberta 2026, divergência header/body, versão não suportada, esquemas/required reais, JSON/SSE fragmentado, IDs, cursors, Tool inválida, isError, found=false e vazio válido. Não permitir fallback de protocolo silencioso.
5. **Chat e resiliência:** limites UTF-16/400/413, refusas, indisponibilidade, budget, uma geração por conversa, reset, desconexão e ausência de streaming fictício. Inferência real somente com corpus/custo autorizados.
6. **Propagação e revogação:** commit → novo snapshot → geração publicada → caches/memórias, incluindo alteração de metadados, exclusão, rollback e startup indisponível. Falha de qualquer confirmação impede selo de sincronização global.
7. **E2E visual:** desktop/tablet/mobile, ambos os temas, teclado/foco/diálogos, seleção/cópia integral e movimento reduzido. Home, AI, Pixel Grid, Modular Assembly, Header e preferências sem regressão.

Cada execução registra commit, perfil, origem de dados, configuração não sensível, verificações, skips e limitações. Relatório sem payloads privados. G-09 foi encerrado por decisão de escopo. Uma avaliação semântica futura exige dados e métricas rastreáveis, sem pressupor RAGAS ou resultados aprovados.
