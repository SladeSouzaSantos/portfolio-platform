# Mapeamento das demonstrações e roadmap incremental

[Baseline](README.md), [arquitetura](architecture.md), [acesso](security-and-access.md) e [plano de testes](environments-and-testing.md). Itens futuros são backlog, não autorização para implementá-los nesta Fase 0. Mudanças necessárias nos serviços Java exigem tarefas próprias nos respectivos repositórios.

## Demonstração → contrato suportado

| Área atual / origem | Contrato real identificado | Compatibilidade, limitação e ação futura |
|---|---|---|
| Home e navegação compartilhada | Não dependem de backend | Preservar interfaces, motion, temas, tooltips e URLs |
| Studio visitante | Dashboard e sete listagens usam os contratos públicos via BFF, com ativação por operação em DEV | As oito áreas estão [homologadas em DEV](evidence/i07-public-dashboard-dev.md). Administração e PROD aguardam autorização e aceite próprios. |
| Studio Dashboard: catalogMetrics, IDs únicos, cursos concluídos | GET catalog/summary e courses/statistics | Adaptar unidades e recorte; fontes/snapshots/incompletude não possuem os mesmos indicadores reais. Não preencher ausência com zero |
| Projetos | Catalog projects/list/detail; Admin projects e vínculos | Resumos de leitura diferentes de View administrativa; nature/visibility/verification separados. DTO de Update por recurso, version e proteção de importados |
| Experiências | Catalog experiences/list/detail; Admin experiences, areas/notes/evidence/technologies/skills/projects | Leitura usa meses; escrita usa LocalDate com primeiro dia. Relações exigem mesmo domínio/perfil quando aplicável |
| Formação acadêmica | Catalog educations/list/detail; Admin educations/coursework/limitations/skills | Preservar status/datas/evidências; não reduzir todo não concluído a em andamento |
| Cursos e certificações | Catalog courses/tracks/statistics; Admin courses/providers/tracks/vínculos | Curso livre não equivale a certificado ou certificação de fabricante. Não há download de certificado no contrato observado |
| Competências e tecnologias | Catalog skills/technologies/evidence/semantic-relations; Admin vocab e associações | Vocabulário completo, índice curado, claim declarado e evidência são unidades distintas; sem proficiência inferida |
| Fontes e evidências | Recursos administrativos por projeto/experiência e metadados em DTOs de leitura | Sem lista global de SourceDocument/anexos. Paths, notas e URLs não podem virar preview público automático |
| Documentos e snapshots | GET knowledge/documents/snapshot atual, interno | Sem histórico, criação/publicação, status de ingestão ou revisão global. Não enviar conteúdo integral como biblioteca pública |
| Busca/filtros/ordenação/paginação: queryRecords | page/size no REST; ownerId em Admin específico; evidence name e consulta MCP por tecnologia/status | UI usa page 1, Java page 0. Converter somente na fronteira. Busca/filtros globais e ordenação não existem de forma genérica; não filtrar página parcial como total |
| Seleção e detalhes relacionados | GET por ID e recursos de vínculo | Seleção local pode continuar; permissão por ID e paginação de vínculos precisam ser validadas. Não supor endpoint de detalhe em toda coleção |
| Prévia de Login/Logout: SessionPresentation | Knowledge Basic local; nenhuma sessão administrativa compartilhada | OIDC/sessão BFF/delegação são futuros. `administrator-preview` não pode ser promovido a permissão real |
| Prévia de create/update/delete/visibility/publish/synchronize | Parte do CRUD existe; version/conflitos/auditoria reais | Publish/synchronize não existem; visibility só no Update de projeto e com semântica de código, não publicação geral. Não habilitar ações indiscriminadamente |
| MCP: conexão, descoberta e catálogo ilustrativos | server/discover + tools/list em 2026-07-28 | Separar transporte, versão/schema e execução. Status só após resposta real; nenhuma sessão MCP legada presumida |
| MCP: 10 Tools com schemas ilustrativos | 17 Tools reais | [Matriz de parâmetros/resultados](contracts/mcp-server.md). Não reaproveitar limits/category/datas/experienceId incompatíveis |
| MCP: formulário/JSON/JSON Schema | inputSchema descoberto e revisado | O form atual suporta apenas parte dos tipos; JSON continua alternativa. Schema desconhecido não autoriza execução arbitrária |
| MCP: resultado e cópia | JSON-RPC + content textual JSON/texto, isError, found/data | Preservar original integral e feedback da Clipboard API; não converter ausência em falha de rede ou erro de Tool em empty |
| MCP: histórico local de até 20 execuções | Sem API de histórico/auditoria MCP | Pode continuar histórico efêmero da UI, claramente local, sem persistir parâmetros privados; não é trilha oficial |
| MCP: Configurações | Configuração do servidor, sem API administrativa de settings observada | Exibir informação segura/capacidades; não expor endpoints/tokens ou aceitar destino livre do cliente |
| AI: pergunta exata, resposta CareerResponse e cópia | POST /portfolio, texto simples/Session-Id | Executor mock e rich DTO não são API. Adapter textual, cópia integral, pergunta real limitada e conteúdo inerte |
| AI: Nova conversa/estado React | Memória em processo por chave, sem histórico remoto/TTL/ownership | Gerar vínculo no BFF, um processamento por conversa; reset não equivale a exclusão remota |
| Estados loading/empty/error/partial/stale/incomplete | Há erros reais e limites; nem todos possuem metadata de atualidade/parcialidade | Derivar estados de evidência efetiva por painel. Não simular dado atualizado, evento de auditoria ou sincronização |

## Fases e dependências

### DEV local, TEST descartável

O [plano de integração incremental e CI/CD](incremental-ci-plan.md) mantém `dev` para DEV e `main` para PROD. TEST é um contexto automatizado temporário. D-04 elimina a dependência de duas pilhas locais simultâneas. As fronteiras aprovadas e os bloqueios de execução real continuam vigentes.

| Ordem | Entrega | Condições para avançar |
|---|---|---|
| 1 · I-05.1 | Adapters interno e público separados. [Sonda interna em DEV](evidence/i05-knowledge-dev.md) e [sonda pública em DEV](evidence/i05-knowledge-public-dev.md) com catálogo sintético | O I-07 usa somente a operação pública com opt-in em DEV. Administração continua condicionada a I-03/I-06 |
| 2 · I-05.2 | **Adapter implementado.** Descoberta dos 17 schemas e execução das Tools no Java descartável com catálogo sintético. SSE e falhas cobertos em fixtures | Descoberta DEV administrativa e execução de Tools dependem de I-03/I-06 e da autorização de I-09 |
| 3 · I-05.3 | **Adapter implementado.** Texto, isolamento e limites locais em fixtures. Validação independente de entrada na 8081 antes do modelo | Chat público depende de I-04 e I-10, com corpus autorizado, política de sessão/memória e controle de custo |
| Trilha de homologação | Topologia, identidade, sessão e autorização em TEST descartável. I-03.2 → I-03.3–I-03.5 → I-06 | Nenhuma consulta ou escrita administrativa real antes do aceite ponta a ponta. I-04 permanece condição da consulta pública |

O grafo geral abaixo mantém as dependências de ativação real. A trilha offline de I-05 depende da fundação e dos contratos fixados. A ativação exige contratos homologados e o aceite da superfície correspondente. I-11 a I-13 continuam condicionados à política de autorização, auditoria e revogação.

```mermaid
flowchart TD
    F0[Fase 0: inventário e decisões documentadas] --> I01[I-01: decisões arquiteturais]
    I01 --> I02[I-02: fundação server-side BFF]
    I01 --> I03[I-03: identidade e delegação]
    I02 --> I03
    I01 --> I04[I-04: recorte público e PROD Java]
    I02 --> I05[I-05: adapters e resiliência]
    I03 --> I06[I-06: sessão compartilhada]
    I04 --> I07[I-07: consulta pública do Studio]
    I05 --> I07
    I06 --> I08[I-08: administração de consulta]
    I05 --> I09[I-09: descoberta e execução MCP]
    I06 --> I09
    I04 --> I10[I-10: chat isolado]
    I05 --> I10
    I08 --> I11[I-11: CRUD autorizado e auditoria]
    I11 --> I12[I-12: propagação e revogação]
    I12 --> I13[I-13: publicação e retirada públicas]
    I07 --> I14[I-14: homologação integrada]
    I09 --> I14
    I10 --> I14
    I13 --> I14
```

O grafo expressa precedências, não execução paralela autorizada. I-11 pode ser exercido em TEST isolado sem publicação pública; operações de visibilidade/exclusão expostas publicamente continuam bloqueadas até I-12/I-13.

## Aceite de I-01, I-02 e andamento de I-03 em 16/12/2026

| Critério | Evidência e situação |
|---|---|
| I-01 · Escopo e responsabilidades | **Atendido.** [D-01 a D-05](decisions/i01-local-foundation.md) registram BFF, Java independente, acesso e ambiente inicial. G-09 encerrado por decisão explícita de excluir RAGAS |
| I-01 · Identidade e auditoria | **Direção local aprovada.** [D-06](decisions/i01-local-foundation.md) define Keycloak, Code + PKCE, PostgreSQL independente, Quarkus OIDC e RBAC por operação. Better Auth é candidata. Delegação e política final de sessão pendentes |
| I-01 · Visibilidade | **Pendente.** P-05 exige contrato público por registro, atributo, fonte, relação e total, com revogação em MCP, RAG, memória e caches |
| I-01 · Operação | **D-04 atualizado.** DEV é desenvolvimento e homologação funcional. PROD é produção. TEST é o contexto automatizado temporário. A topologia de primeira conexão real, a segurança de PROD e os limites medidos seguem pendentes |
| I-02 · Configuração e transporte | **Atendido offline.** [Fundação](foundation-i02.md) valida perfis locais, destinos, operações, limites, cancelamento, correlação e ausência de replay. Cliente real bloqueado, sem rota, proxy ou banco |
| I-02 · Erros e i18n | **Atendido offline.** Contrato sem texto, catálogos íntegros, 11 códigos cobertos e mensagem genérica para desconhecidos |
| I-02 · Isolamento | **Atendido no build local.** [Validação](evidence/i01-i02/validation.json) inclui compilação negativa no cliente e inspeção de JS, HTML e RSC das demos. Sem credenciais reais, sessões ou serviços em execução |
| I-02 · Aceite integrado | **Pendente.** Revalidar isolamento, destinos e prazos na topologia aprovada. Não há evidência de operação real ou segurança de PROD |
| I-03.1 · Preparação | **Documentada.** [Contrato e critérios de aceite](identity-i03.md), [versões e laboratório](identity-lab-i03.md). Sem instalação, provisionamento, Login, mudança Java ou adaptação da UI |
| I-03.2 · Preparação local | **Parcial.** [Compose e operação](../../infra/identity/README.md), imagens fixadas, importação e ensaio OIDC anterior em DEV. Faltam validação conjunta nos dois perfis, testes de reinício e persistência |
| I-03.2 · Segurança de rede | **Evidência NAT Linux obtida. Homologação integrada pendente.** O [comparativo Linux](evidence/i03-2-linux-comparison.md) completou 6/6 positivos em cada rodada. Com roteamento direto ativado, 4/12 conexões negativas abriram. Com a opção desativada, 12/12 foram bloqueadas. O controle separado de publicação em bridge exclusivamente interna em Linux ficou inconclusivo. No [Docker Desktop](evidence/i03-2-maintenance-result.md), o bloqueio local continua vigente. A [proposta de ambientes](incremental-ci-plan.md) prioriza TEST no CI e não depende de nova investigação do Desktop. |
| I-03.3 a I-03.5 · Homologação | **G-01 aberto.** [Descoberta](evidence/i03-i09-discovery-test.md), [sessões com OIDC](evidence/g01-session-test.md) e [dois BFFs com emissor simulado](evidence/g01-hardening-test.md). Política aprovada para ensaio. Primeiro selecionar distribuição corrigida e repetir SCA. Depois comprovar concorrência com IdP real, Logout integrado, limite residual, chaves e auditoria, isolamento de DEV e aprovação explícita. I-06 continua condicionado a I-02 e G-01 |

## Backlog com critérios de aceite

| ID / prioridade | Escopo e responsável principal | Dependências | Critérios de aceite verificáveis |
|---|---|---|---|
| I-01 / P0 | Decidir política pública, identidade e ambientes — arquitetura, produto e responsáveis Java | G-01/02/03/08/10 | Definição de registro e campo público, IdP, biblioteca, delegação, sessão, perfis e limites aprovados. Não declarar corpus público com base só em URL mascarada |
| I-02 / P0 | Fundação BFF server-side — frontend | I-01, instruções 11–13 | Configuração validada por ambiente, módulos exclusivos de servidor, allowlists, nenhuma chamada de negócio em build/cliente; nenhuma credencial/host interno em bundle/HTML/RSC. Sem proxy arbitrário ou acesso a bancos |
| I-03 / P0 | [Identidade e delegação](identity-i03.md) — segurança, frontend, IdP e Java | I-01 D-06 e fundação offline de I-02 | Provar PKCE, sessão protegida e revogável, tokens por audiência, autorização por operação e objeto, rejeições e autoria individual em Knowledge e MCP. Aprovar riscos residuais e registrar resultados em TEST |
| I-04 / P0 | APIs públicas/produção e recorte de domínio — Knowledge e consumidores | I-01 | **Parcial.** A [listagem de projetos](evidence/i04-public-projects.md) aplica publicação explícita por registro, DTO próprio e total filtrado. Permanecem pendentes os demais GET públicos, relações, evidências, corpus, fluxo de aprovação/retirada e homologação de perfis e autorização interna |
| I-05 / P1 | Clients/parsers, erros e deadlines — frontend | I-02 e contratos fixados. Ativação depende do aceite por superfície | I-05.1 separa as leituras interna e pública do Knowledge. [I-05.2](contracts/mcp-server.md#testes-e-lacunas) e [I-05.3](contracts/portfolio-ai.md#testes-e-qualidade) entregam adapters server-side e testes com os gates de interface preservados |
| I-06 / P0 | Sessão administrativa compartilhada — frontend/segurança | I-02/I-03 | Studio e MCP reconhecem a mesma sessão real; cookie seguro/store/TTL/rotação/CSRF; Logout/expiração retiram dados em abas/caches e impedem chegada tardia. Preview não consegue chamar handlers protegidos |
| I-07 / P1 | Studio consulta pública — frontend/Knowledge | I-04/I-05 | **Concluído e homologado em DEV para as oito áreas do visitante.** [Dashboard e consolidação](evidence/i07-public-dashboard-dev.md). A administração do Studio e a homologação de PROD têm critérios próprios. |
| I-08 / P1 | Studio consulta administrativa, fontes e auditoria — frontend/Knowledge | I-05/I-06 | Views mínimas autorizadas por objeto; auditoria mostra eventos reais e ator; importados/protegidos e relações identificados. Fontes globais/anexos ausentes continuam indisponíveis; nada restrito no payload público |
| I-09 / P1 | Console discovery e execução de consulta — frontend/MCP | I-05/I-06 e recorte autorizado | **Descoberta OIDC e consulta de projeto em TEST.** [Login OIDC e descoberta](evidence/i03-i09-discovery-test.md), [formulários](evidence/i09-mcp-forms-test.md) e [autorização Java por Tool e projeto com mTLS](evidence/i09-mcp-project-authz-test.md). A consulta Java usou identidades sintéticas e concessões estáticas. A ativação aguarda G-01, OIDC real e aprovação da fonte definitiva de permissões. DEV e PROD desabilitados. |
| I-10 / P0 | Chat público isolado e protegido contra abuso — frontend/AI | I-04/I-05; storage e corpus aprovados | **Matriz de inferência conversacional local aprovada em TEST.** [Inferência inicial](evidence/i10-local-conversation-test.md) e [continuação](evidence/i10-local-conversation-continuation-test.md) comprovam RAG e MCP individuais e combinados, continuidade, retirada em voo e recibos idempotentes no executor de TEST. [MCP](evidence/i10-public-projects-java-test.md), [snapshot](evidence/i10-public-snapshot-test.md), [indexação](evidence/i10-public-vector-test.md), [avaliação semântica](evidence/i10-public-semantic-test.md), [sessões e memória](evidence/i10-anonymous-sessions-test.md) e [quotas](evidence/i10-quotas-test.md) preservam os respectivos recortes. Pendentes propagação de revisão entre serviços e réplicas, guardrails do produto, defesa de borda, retenção física e homologação do provedor e da rota do produto. DEV e PROD desabilitados. |
| I-11 / P1 | CRUD por agregado, somente em contexto autorizado — frontend/Knowledge | I-08 e isolamento TEST | Create/Update por DTO exato, version obrigatório, conflitos 409 recuperáveis; importados e dependências preservados; ator e estados auditados após commit real. Sem PATCH/PUT genérico, bulk ou retries cegos. Primeiro em dados sintéticos, sem alterar seed histórico |
| I-12 / P0 | Propagação/revogação verificável — Knowledge/MCP/AI e operação | I-04/I-11 | Revisão/recorte/generation conhecidos por contrato de status; mudança e exclusão não permanecem em MCP/RAG/memória/cache além da política aprovada; falha bloqueia acesso inseguro, rollback preserva última geração permitida, testes de corpus retirado e conversas antigas |
| I-13 / P0 | Habilitar publicação/visibilidade/exclusão públicas — frontend e Java | I-12 | Nenhuma ação promete publicação/sincronização sem contrato e confirmação de todos os estágios; política de retirada homologada; atualização somente no startup não aceita como revogação imediata |
| I-14 / P1 | Homologação fim a fim, UX e avaliação — QA/arquitetura | Incrementos escolhidos concluídos e gates resolvidos | Suítes de contrato/segurança/resiliência em TEST, quatro rotas/temas/viewport/teclado/redução de movimento, sem regressão. Evidências separadas de testes determinísticos e avaliação semântica, skips e limitações explícitos, nenhuma promoção PROD automática |

### Recorte recomendável para os primeiros incrementos

A [primeira leitura interna em DEV](evidence/i05-knowledge-dev.md) e o [recorte público](evidence/i05-knowledge-public-dev.md) usam referências e operações separadas. O I-07 começou pela lista de Projetos e concluiu a integração das oito áreas visitantes em DEV. A [homologação persistente de Projetos](evidence/i07-knowledge-studio-persistent-dev.md) cobriu IDs e nomes aprovados, retirada e atualização do total. Novas publicações exigem revisão explícita dos registros. Descoberta no MCP Console e chat público preservam seus gates de identidade, corpus e limites.

### Continuidade da integração do Knowledge Studio

Após I-05.2 e I-05.3, manter no roadmap a substituição progressiva dos dados demonstrativos do Studio pelos dados reais dos serviços Java existentes. Preservar os componentes, o layout, o Design System e o Motion System conforme cada recorte for integrado. As cinco áreas homologadas em DEV usam projeções públicas aprovadas.

| Abrangência futura | Incrementos e condições |
|---|---|
| Dashboard | Resumo público consolidado, sem nova migration, homologado em [TEST descartável](evidence/i07-public-dashboard-test.md) e [DEV](evidence/i07-public-dashboard-dev.md). Os indicadores conferem com as sete listagens públicas. |
| Projetos, incluindo detalhes, tecnologias, busca, filtros e classificações | I-04/I-07. Campos, filtros e totais sobre o conjunto autorizado já homologados em [DEV](evidence/i07-public-projects-v2-dev.md). |
| Experiências profissionais e formação acadêmica | I-04/I-07. Projeções, tabelas, detalhes e relações homologados em [TEST descartável](evidence/i07-public-career-test.md) e [DEV](evidence/i07-public-career-dev.md). A V9 e a leitura restrita nas duas views estão ativas em DEV. |
| Cursos e certificações, competências e tecnologias | I-04/I-07. Projeções homologadas em [TEST descartável](evidence/i07-public-learning-test.md) e [DEV](evidence/i07-public-learning-dev.md). A V10 está ativa com 130 cursos, 6 trilhas, 106 competências, 87 tecnologias e 467 relações aprovadas. A revisão do incremento está em [Tarefas](TASKS.md). |
| Fontes e evidências | I-04/I-07. Projeção V11, leitura restrita, BFF e interface homologados em [TEST descartável](evidence/i07-public-sources-test.md) e [DEV](evidence/i07-public-sources-dev.md). A V11 está ativa. O catálogo público está vazio por decisão de privacidade. Publicações futuras exigem aprovação por fonte, link e vínculo. |
| Documentos e snapshots | I-04/I-07. Projeção de metadados e relações homologada em [TEST descartável](evidence/i07-public-documents-test.md) e [DEV](evidence/i07-public-documents-dev.md). A V12 está ativa e o catálogo público está vazio por decisão de privacidade. O snapshot para ingestão mantém acesso mTLS próprio, e as leituras de gestão são futuras no I-08. |
| Autenticação e funcionalidades administrativas | I-03/I-06 para identidade e sessão, I-08/I-11 para consulta e gestão e I-12/I-13 para propagação e retirada. Cadastro, edição, exclusão, publicação e demais ações de gestão exigem autorização administrativa por operação e objeto. |

Reutilizar os [endpoints existentes](contracts/knowledge-service.md) quando atenderem à semântica e às permissões da área. Evoluir os contratos Java somente diante de uma lacuna comprovada e homologar a projeção correspondente antes de substituir os dados demonstrativos. Visitantes consultam os registros, campos e relações destinados ao portfólio. Cada entrega segue as dependências e os critérios de aceite existentes.

O **G-01** permanece aberto até a seleção de uma distribuição corrigida do Keycloak, a revisão da janela residual e a homologação com o provedor real em dois BFFs. A ativação administrativa em DEV exige autorização posterior. A futura execução de Tools também depende de autorização efetiva por operação e objeto. O formulário e a validação local do I-09 são independentes dessa ativação.

### Projetos do visitante · projeção enriquecida

A [consolidação do Knowledge Service](knowledge-consolidation.md) reuniu as três superfícies na instância original em DEV. A [homologação](evidence/i07-knowledge-consolidated-dev.md) confirmou as permissões distintas, o datasource restrito, os 28 projetos e os consumidores MCP e Portfolio AI. O leitor 8444 fica reservado para retorno. O aceite da autenticação delegada do BFF e o de PROD continuam pendentes.

1. **Homologado em TEST.** A retirada de publicação e os testes de segurança foram executados com catálogo sintético. [Evidência do ensaio](evidence/i07-public-projects-v2.md).
2. **Homologado em DEV.** A V8 foi aplicada após restauração verificada do backup. O Studio exibe somente campos aprovados para os 28 projetos. O contrato v1 continua disponível, e o repositório só aparece se o código ainda for público. [Evidência da ativação](evidence/i07-public-projects-v2-dev.md).

Cada etapa deve verificar o isolamento de campos e registros, a retirada sem cache e a regressão do v1 e das APIs internas. A aprovação do contrato e dos valores antecede a habilitação em DEV. A interface reaproveita os componentes do Studio conforme cada operação for autorizada.

Para CRUD, iniciar com um recurso suportado e bem delimitado em TEST, como vocabulário ou registro manual, antes de operações profissionais com vínculos. Publicação, sincronização, fontes globais, anexos e histórico remoto exigem contratos adicionais; não são obrigatoriamente parte do primeiro release integrado.

## Critérios de encerramento desta Fase 0

- Referências exclusivas fixadas e inventário rastreável; RAG intacto e divergência RAGAS registrada.
- Separação Next.js BFF/Java e estrutura futura documentadas, sem código de integração.
- Mapeamento de demos, contratos ausentes, política pública/admin, produção, sessão e revogação registrados.
- Instruções 11/12/13 conectadas ao despacho do AGENTS.md sem replicar suas regras gerais.
- Backlog com responsáveis, dependências e aceite; testes históricos diferenciados de validação realizada agora.
- Somente documentação/orientação alteradas; nenhuma chamada de negócio, instalação, commit ou push.
