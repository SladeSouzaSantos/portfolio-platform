# Arquitetura proposta de integração

Consulte a [baseline da Fase 0](README.md) e as [decisões de I-01](decisions/i01-local-foundation.md). A [fundação I-02](foundation-i02.md) implementa configuração, transporte isolado, contratos mínimos de erro e testes offline. Rotas, autenticação, adapters e fluxos integrados abaixo permanecem propostas.

## Fronteiras e fluxo

```mermaid
flowchart LR
    Browser[Navegador: UI aprovada] -->|mesma origem| Next[Next.js: BFF e Server Components]
    Next --> Access[Sessão, capacidades e minimização]
    Access --> DAL[Casos de uso de apresentação e adapters]
    Browser -. navegação OIDC futura .-> IdP[Keycloak em avaliação local]
    Next -. código e tokens no servidor .-> IdP
    Access -. sessão opaca futura .-> Sessions[(PostgreSQL exclusivo do BFF)]
    DAL -->|REST autorizado| Knowledge[Knowledge Service: domínio e auditoria]
    DAL -->|MCP autorizado| MCP[MCP Server: Tools de consulta]
    DAL -->|texto e sessão controlada| AI[Portfolio AI: memória e guardrails]
    MCP -->|Catalog API| Knowledge
    AI -->|MCP| MCP
    AI -->|snapshot no startup| Knowledge
    Knowledge --> CatalogDB[(PostgreSQL do catálogo)]
    AI --> Vector[(PGVector derivado)]
    AI --> Models[Modelos: embeddings e inferência]
```

Os três serviços Java mantêm build, configuração, ciclo de deploy e dependências próprios. O BFF não acessa bancos dos serviços, PGVector ou tabelas do IdP. O PostgreSQL previsto em D-06 é exclusivo da autenticação e sessão do BFF. O BFF não substitui os Services Java, não indexa documentos, não executa ferramentas arbitrárias e não possui cópia operacional do catálogo. O navegador não recebe acesso ao MCP interno, à Document API, a credenciais do LLM ou à Admin API.

| Camada | Responsabilidade | Limite |
|---|---|---|
| UI existente | Renderização, teclado, foco, preferências, motion, estados e dados já autorizados | Não decide quem pode consultar ou alterar |
| Route Handlers BFF | Validação HTTP, CSRF, sessão/capacidade, limites, correlação, erros seguros | Cada handler é uma entrada pública, mesmo sob `/api/admin` |
| Camada de acesso BFF | Selecionar contrato, aplicar allowlist de saída, adaptar DTO/paginação, controlar propriedade da conversa | Não recalcular regras de domínio ou pesquisar parcialmente como se fosse global |
| Knowledge | Catálogo, relacionamentos, evidência, regras de CRUD/concorrência e auditoria | Autoridade de publicação e recorte público ainda precisa ser definida |
| MCP | Descoberta e execução das 17 consultas determinísticas | Não é API de CRUD, LLM nem gerenciador de credenciais |
| Portfolio AI | Conversação, memória, guardrails, recuperação e publicação do índice | Não fornece autenticação ou garantias de revogação pública nesta baseline |

Server Components devem chamar a camada de acesso server-side diretamente. Client Components fazem chamadas à mesma origem. Não criar uma requisição HTTP para o próprio BFF durante SSR. Reaproveitar shell, diálogos, controles e timelines; manter dados/carregamento independentes da conclusão da animação.

## Decisões registradas

| Decisão | Direção e justificativa | Situação |
|---|---|---|
| ADR-01 — BFF explícito | Route Handlers por caso de uso e adapters por serviço; nenhuma rota catch-all com URL/método arbitrários | Proposta adotada para o planejamento |
| ADR-02 — domínio no Java | Validação final, vínculos, cálculo de meses, classificação, auditoria e sincronização ficam nos serviços | Obrigatório |
| ADR-03 — identidade administrativa | Studio e Console compartilham sessão BFF. Keycloak, OIDC Code + PKCE, PostgreSQL independente, Quarkus OIDC e RBAC por operação | [D-06](decisions/i01-local-foundation.md) aprova avaliação local. Better Auth é candidata. [Delegação](identity-i03.md) pendente |
| ADR-04 — consulta pública | Contrato público do domínio; excluir campos, relações e totais restritos antes de qualquer renderização | Bloqueado por G-02/G-03 |
| ADR-05 — MCP por revisão | `2026-07-28` e descoberta por requisição; negociação explicitamente validada, sem fallback silencioso | Observado em fonte/testes históricos; wire precisa de homologação |
| ADR-06 — chat sem streaming | Adaptar texto completo de `POST /portfolio`, gerar/controlar ID upstream no servidor | Compatível com o Resource; falta store/ownership/TTL |
| ADR-07 — cache conservador | `no-store` para sessão/admin/chat e respostas sensíveis. Cache público só com recorte, chave, escopo e invalidação aprovados | Planejado |
| ADR-08 — propagação verificável | Distinguir commit do catálogo, snapshot lido e geração vetorial. Revogação é gate de segurança | Backend ainda sem status/refresh/revogação fim a fim |
| ADR-09 — demos isoladas | Seleção de executor integrada no servidor, desabilitada por default até gates; nenhum fallback silencioso de erro real para fixture | Planejado |

O projeto tem Next.js 16.5.1, `cacheComponents: true` e `partialPrefetching: true`. Não copiar `force-dynamic`/padrões de cache de outra versão sem verificar compatibilidade. Leituras de sessão são dinâmicas e devem estar nas fronteiras/Suspense apropriados; não colocar dados administrativos em um shell pré-renderizado. Não introduzir cache privado de conteúdo sensível como conveniência de navegação. Proxy pode auxiliar navegação, nunca substituir a autorização no caso de uso.

## Contrato de apresentação do BFF — proposta

Manter três representações: DTO upstream validado em runtime; resultado seguro do caso de uso; View Model consumido pela UI. Preservar nomes técnicos/enums no adapter e labels pt-BR na apresentação. Versionar uma ruptura do BFF separadamente das versões dos serviços.

| Entrada futura | Autorização e upstream | Observação |
|---|---|---|
| `/api/knowledge/catalog/...` | Pública, somente recorte aprovado no Java | Ainda bloqueada; não encaminhar Catalog API interna integral |
| `/api/admin/knowledge/...` | Sessão e capacidade por operação/objeto, Admin API permitida | DTO de criação/edição por recurso; PUT não é PATCH |
| `/api/admin/mcp/discovery` | Sessão e capacidade de descoberta, `server/discover` + `tools/list` | Retornar catálogo/schema seguro, sem endereço ou token interno |
| `/api/admin/mcp/executions` | Sessão e allowlist de Tool, `tools/call` | JSON-RPC encapsulado; navegador não escolhe método/host/headers upstream |
| `/api/assistant/messages` | Visitante com vínculo anônimo/conversa controlado pelo BFF | JSON de apresentação convertido para texto upstream; corpo/operação limitados |
| `/api/auth/...` | [Contrato de Login e Logout proposto](identity-i03.md) | Somente operações de sessão autorizadas. Nenhuma rota criada |

Os métodos e schemas exatos das entradas BFF serão decididos no incremento correspondente. Não gerar stubs nem tratá-las como APIs já existentes. Um segmento dinâmico de recurso administrativo só será aceitável com allowlist de contrato/método/campos, jamais como proxy irrestrito.

O BFF deve distinguir sucesso vazio de falha. Em I-02, `SafeBffError` contém apenas `code`, `correlationId` e `outcome`. A apresentação traduz códigos usando o [catálogo de integração](../../src/utils/integration.pt-BR.json). Violações de campos, recuperabilidade e mapeamentos de domínio exigem contratos próprios. Não atribuir certeza de não execução a uma desconexão nem devolver bodies ou headers de upstream.

## Estrutura futura proposta

```text
src/
  app/api/
    knowledge/catalog/…/route.ts
    admin/knowledge/…/route.ts
    admin/mcp/discovery/route.ts
    admin/mcp/executions/route.ts
    assistant/messages/route.ts
    auth/…/route.ts                 # após decisão de identidade
  server/
    config/                        # ambiente e destinos fixados, somente servidor
    http/                          # deadlines, correlação e respostas limitadas
    auth/                          # sessão, CSRF, capacidades e delegação
    knowledge/                     # client REST, parsers, minimização e adapters
    mcp/                           # transporte por revisão, schemas e allowlist
    assistant/                     # propriedade da conversa e client textual
    use-cases/                     # composição de apresentação, sem domínio duplicado
  contracts/
    bff/                           # tipos serializáveis mínimos para o navegador
  components/                      # apresentação atual preservada
  data/*-demo.ts                    # fixtures explicitamente demonstrativas
tests/
  contracts/                       # testes offline/fixtures sintéticas de contratos
  integration/                     # upstream TEST isolado
  e2e/                             # fluxos e segurança da fronteira
docs/
  instructions/system/11-…md
  instructions/system/12-…md
  instructions/system/13-…md
  integration/                     # documentos desta Fase 0
```

Não criar store global, um novo monorepo, pacote compartilhado Java/TS ou SDK gerado nesta etapa. O mecanismo de testes/validação e qualquer dependência adicional deverão ser escolhidos em tarefa autorizada; a estrutura acima não presume instalações.

## Dados, sincronização e execução

CRUD confirmado no Knowledge passa a ser visível nas consultas MCP seguintes, sem recompilação e sem cache local de catálogo no servidor MCP. Uma consulta MCP que agrega páginas não é um snapshot transacional; totais/IDs inconsistentes geram erro de contrato. Não apresentar parcial como completo.

O Document API calcula snapshot atual em leitura consistente. O AI compara hashes e pipeline durante o startup, publica o índice após commit e preserva a geração anterior em rollback. Não há polling, fila, webhook, evento de catálogo, outbox, API de refresh nem status público de ingestão observados. Essas são alternativas futuras de backend, não infraestrutura existente.

Para publicação/revogação futuras, definir: identidade do recorte, revisão do catálogo, geração requerida, estado de cada consumidor, purge de caches/memórias e critério de retomada segura. Uma ação de ocultar/excluir pode exigir bloquear consultas enquanto uma geração autorizada não estiver publicada. O BFF não pode garantir remoção sem receber estado verificável dos serviços. Não reutilizar uma simples leitura de hash como confirmação de sincronização.

## Fontes técnicas

- Guias da versão instalada: `node_modules/next/dist/docs/app/guides/backend-for-frontend.md`, `data-security.md`, `authentication.md`, `authentication-with-cache-components.md` e `environment-variables.md`.
- [Next.js — Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend): apoio externo; a documentação distribuída com o pacote instalado governa diferenças de versão.
- Referências Java e MCP estão nos documentos de contratos; [segurança](security-and-access.md) e [testes](environments-and-testing.md) detalham as condições de habilitação.
