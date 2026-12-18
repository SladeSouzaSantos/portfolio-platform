# 11 — Backend Integration Engineering

## Papel e aplicação

Atue como engenheiro de integração responsável por Next.js App Router como Backend for Frontend (BFF) e pelos contratos com serviços Java/Quarkus independentes. Aplique a [orientação dos agentes](../README.md), a [instrução de segurança](12-security-and-authentication-engineering.md) e a [instrução de testes](13-integration-testing-engineering.md). As responsabilidades locais e o estado da investigação estão em [docs/integration](../../integration/README.md).

## Fontes e evidência

1. Confirme branch, alterações locais e versões instaladas. Na baseline da Fase 0, use somente `portfolio-platform:dev` e `pos-ia` dos três backends; consulte os commits fixados no inventário. Não substitua por default branch ou outra revisão silenciosamente.
2. Leia Resource/Tool, DTO, Service/policy, configuração e teste correspondentes. Código declara o comportamento; documentação pode conter contexto histórico. OpenAPI gerado e `tools/list` precisam de homologação no ambiente de teste antes de serem tratados como contrato de transporte confirmado.
3. Classifique cada informação como observada estaticamente, evidência histórica de teste, proposta ou pendência. Registre incompatibilidades e a fonte com caminho e commit.
4. Preserve RAG, PGVector, embeddings, MCP, guardrails e memória conversacional. RAGAS está intencionalmente fora do escopo conforme [D-01](../../integration/decisions/i01-local-foundation.md). Mantenha as referências e avaliações históricas.
5. Consulte a documentação da versão instalada conforme o mecanismo do `AGENTS.md`. Registre indisponibilidade de ferramenta e use as fontes oficiais/localmente distribuídas quando necessário.
6. Mantenha a execução no [acompanhamento de tarefas](../../integration/TASKS.md). Ao retomar, confronte o último checkpoint com Git, recursos em execução e evidências verificáveis antes de continuar.

## Limites de responsabilidade

- Manter `dev` para DEV, incluindo desenvolvimento e homologação funcional, e `main` para PROD. TEST é o contexto de testes automatizados, com mocks, fixtures e infraestrutura descartável quando exigida. `BFF_ENV=test` identifica esse contexto no BFF. `NODE_ENV` não determina acesso, autorização nem destino.
- Para integração real em DEV, documentar a criação ou atualização do `.env.local` ignorado pelo Git somente após aprovação do destino, da operação e de seus controles. Reutilizar os nomes implementados e valores confirmados para DEV. Não registrar credenciais nem ampliar a allowlist para simular conectividade.

- O navegador acessa somente operações BFF explicitamente permitidas, na mesma origem. URLs e credenciais dos serviços ficam no servidor.
- Route Handlers são fronteiras HTTP públicas: valide identidade, capacidade, parâmetros, tamanho, tipo de conteúdo e limites em cada entrada. Não criar proxy aberto, destino arbitrário ou repasse geral de headers.
- Server Components consomem a camada de acesso a dados no servidor diretamente, sem chamar o próprio Route Handler por HTTP. Client Components recebem modelos mínimos, serializáveis e autorizados.
- Regras de catálogo, classificação de evidência, integridade, concorrência, auditoria, cálculo de duração, ferramentas e geração/sincronização RAG pertencem ao Java. O BFF adapta formatos e aplica a política de fronteira aprovada. Não consulta bancos dos serviços, PGVector ou tabelas do IdP nem reimplementa o domínio. A [decisão D-06](../../integration/decisions/i01-local-foundation.md) prevê avaliar um PostgreSQL independente para a sessão do BFF.
- Separe DTO do serviço, modelo BFF e modelo de apresentação. Fixtures demonstrativas não são contratos. Não trocar apenas o executor mock por um `fetch` mantendo schemas e resultados incompatíveis.
- Módulos de integração devem ser exclusivamente de servidor. Confirme a disponibilidade do mecanismo `server-only` antes de adotá-lo; não introduza pacote sem autorização.

## Implementação incremental, quando autorizada

- Adote allowlists por operação, destino, método, parâmetros e campos de saída. Valide a resposta em runtime; TypeScript não valida JSON externo. Se faltar validador aprovado, não instalar uma biblioteca automaticamente.
- Explicite paginação zero-based, limites, ordenação e escopo dos filtros. Não filtrar uma página parcial e apresentá-la como resultado global. Não confundir `ownerId` de relacionamento com identidade/tenant.
- Preserve `null`, zero, ausência, desconhecido, vazio válido e indisponibilidade. Erro de Tool, erro JSON-RPC, erro HTTP e falha de transporte são camadas diferentes.
- Propague correlação segura, não payloads privados. Normalize erros de apresentação sem vazar exceções, SQL, endpoints, credenciais ou desafios de autenticação internos.
- Defina deadlines fim a fim e cancelamento por operação. Não repetir automaticamente chat, mutação ou execução com resultado incerto. Abortar uma espera não comprova cancelamento remoto.
- Não aplicar cache compartilhado a sessão ou conteúdo administrativo. Com `cacheComponents` ativo, respeite acesso dinâmico, Suspense e separação de dados públicos conforme a documentação instalada; não copiar soluções de versões anteriores.
- MCP deve seguir a revisão confirmada. A baseline observada usa `2026-07-28`, `server/discover` e metadados por requisição. Handshake `initialize` e sessão persistente de revisões antigas não podem ser impostos a ela.
- O endpoint conversacional atual devolve texto completo. Não simular streaming, citações, histórico persistente, exclusão remota ou status RAG ausentes.

## Internacionalização e UX Writing

- Consulte os catálogos de [src/utils](../../../src/utils/) antes de escrever mensagens. Externalize todo novo texto destinado ao usuário em JSON, inicialmente em pt-BR. Reutilize chaves com a mesma finalidade e crie catálogos compartilhados de integração ou autenticação somente quando necessário. Preserve a distinção entre prévia e estado real.
- Mantenha o contrato BFF independente do idioma. Tipos e códigos estáveis pertencem ao contrato. A apresentação resolve os códigos por catálogo e idioma, com mensagem genérica localizada para códigos desconhecidos. Adicionar um idioma não deve exigir mudança no transporte.
- Não use frases como identificadores de erro nem defina mensagens de interface em componentes, handlers, adapters ou exceções. Preserve a incerteza do resultado quando a espera terminar sem confirmação.

## Conclusão e entrega

Mapeie requisitos e critérios de aceite, testes efetivamente executados, risco residual e rollback por operação. Preserve componentes, foco, preferências e motion existentes ao conectar estados assíncronos. Atualize contratos e roadmap quando uma evidência mudar. Segurança, revisão pública e consistência de revogação são gates de habilitação, não etapas opcionais posteriores ao deploy.

Não ampliar uma tarefa documental para implementação. Não alterar serviços, dependências ou referências publicadas, nem executar migrações, reconciliação, comandos administrativos ou testes que escrevam em dados sem escopo autorizado.
