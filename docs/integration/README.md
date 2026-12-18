# Integração dos backends

**Atualização de 16/12/2026** · A retomada de `dev@31c590c` preserva [I-01](decisions/i01-local-foundation.md), a [fundação BFF offline](foundation-i02.md) e o [contrato de I-03.1](identity-i03.md). A [janela de manutenção](evidence/i03-2-maintenance-result.md) confirmou que o daemon permaneceu com roteamento direto ativo e que a falha de isolamento persistiu. Consulte a [linha de base](evidence/i03-2-maintenance.md), a [operação local](../../infra/identity/README.md) e o [roadmap](roadmap.md). O inventário da Fase 0, documentado em `4aa6cf9`, mantém as referências originais.

**I-05.1 validado offline e em uma leitura interna DEV.** A [sonda HTTPS](evidence/i05-knowledge-dev.md) exercitou o [adapter paginado do Knowledge](contracts/knowledge-service.md#adapter-i-051) com catálogo sintético. O cliente padrão do BFF continua bloqueado. [D-04](decisions/i01-local-foundation.md) define DEV e PROD como ambientes de aplicação e TEST como contexto temporário de testes automatizados. O [plano de CI/CD](incremental-ci-plan.md) organiza os próximos passos. A [evidência Linux de I-03.2](evidence/i03-2-linux-comparison.md) registra a desativação do diagnóstico e o controle interno inconclusivo.

## Fase 0

**Data:** 13/12/2026. **Status:** arquitetura proposta e inventário estático concluídos; nenhuma integração de negócio implementada ou habilitada. Ambiente de produção não homologado.

## Referências exclusivas

| Repositório de `SladeSouzaSantos` | Branch | Commit inspecionado |
|---|---|---|
| Portfolio Platform | `dev` | [`664a69e857e1c4f28d01cb6bd538b7520ea94c70`](https://github.com/SladeSouzaSantos/portfolio-platform/tree/664a69e857e1c4f28d01cb6bd538b7520ea94c70) |
| Portfolio Knowledge Service | `pos-ia` | [`27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1`](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/tree/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1) |
| MCP Portfolio Server | `pos-ia` | [`3ded6b0c47ce73e4b146046f135e1c695b75728d`](https://github.com/SladeSouzaSantos/mcp-portfolio-server/tree/3ded6b0c47ce73e4b146046f135e1c695b75728d) |
| Portfolio AI | `pos-ia` | [`b2bb933eb5faaeabddd8d605744aed8a58c30a64`](https://github.com/SladeSouzaSantos/portfolio-ai/tree/b2bb933eb5faaeabddd8d605744aed8a58c30a64) |

O HEAD local de `dev` corresponde à referência remota e o workspace estava limpo no início. Os backends foram lidos por GitHub GET, sem checkout, clone, escrita ou execução dos serviços. [references.json](references.json) registra árvores completas e arquivos inspecionados com blob SHA; as referências dos contratos usam commits imutáveis. Não foram consultadas outras branches.

**RAGAS** não foi localizado na inspeção da Fase 0 e está intencionalmente fora do escopo por [D-01](decisions/i01-local-foundation.md). Essa decisão encerra G-09 sem afirmar que houve avaliação. RAG, PGVector, embeddings, MCP, guardrails e memória permanecem intactos.

## Organização

| Documento | Conteúdo |
|---|---|
| [Arquitetura](architecture.md) | Limites BFF/Java, fluxos, decisões, contratos BFF propostos e estrutura futura |
| [Knowledge Service](contracts/knowledge-service.md) | Catalog/Document/Admin APIs da revisão histórica e listagem pública de projetos fixada em [`d57bec0`](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/tree/d57bec0d1f6c067de8b440b090c3bb4b4e8aed14) |
| [MCP Server](contracts/mcp-server.md) | 17 Tools, contratos e diferenças da UI, protocolo `2026-07-28` |
| [Portfolio AI](contracts/portfolio-ai.md) | Texto, memória, erros, limites, RAG e contratos ausentes |
| [Segurança e acesso](security-and-access.md) | Consulta pública, identidade compartilhada, isolamento e gates |
| [Ambientes e testes](environments-and-testing.md) | DEV/TEST/PROD, timeouts, evidências existentes e plano de validação |
| [Mapeamento e roadmap](roadmap.md) | Demos → contratos, dependências e backlog com critérios de aceite |
| [Tarefas e retomada](TASKS.md) | Checkpoint da execução, validações e aprovações pendentes |
| [Instruções permanentes](../instructions/README.md) | Despacho para instruções 11, 12 e 13, integrado ao AGENTS.md |

## Decisões da Fase 0

1. Next.js será BFF de mesma origem; Java continua independente e responsável por regras de negócio, persistência, auditoria, ferramentas, memória e RAG.
2. A camada de servidor será separada de Client Components e fixtures. Endpoints BFF serão explícitos e autorizados, sem proxy genérico ou acesso direto aos bancos dos serviços.
3. A administração de Studio e Console usará uma identidade compartilhada real. OIDC com sessão no BFF é a direção proposta; não existe provedor/SSO nas revisões atuais.
4. A consulta pública depende de um contrato de publicação seguro no domínio. O filtro de fixtures do Studio não pode ser aplicado a dados reais como barreira de acesso.
5. A integração será habilitada por capacidade homologada. As interfaces atuais, incluindo prévias administrativas e motion, permanecem inalteradas nesta etapa.

## Bloqueadores e divergências

| ID | Evidência e impacto | Resolução / etapa |
|---|---|---|
| G-01 | Sem identidade administrativa compartilhada nas revisões fixadas. Knowledge usa Basic local e MCP não autentica | D-06 aprova avaliação local. Homologar [sessão, delegação, capacidades e auditoria por ator](identity-i03.md) antes de administração real |
| G-02 | A listagem de projetos no I-04 exige publicação explícita do registro e projeta `id` e `name`. Agregações, relacionamentos, evidências, MCP e corpus RAG ainda precisam de recortes próprios | Homologar seleção e retirada de registros reais, aprovar cada projeção adicional e verificar a política nos consumidores. [Contrato da lista de projetos](contracts/knowledge-service.md#listagem-pública-de-projetos-i-04) |
| G-03 | Catalog/Document/Admin Resources e a nova listagem pública de projetos têm flags de build próprias. A listagem pública usa opt-in | Homologar os builds e a autorização de cada superfície em produção. A ativação do BFF depende da disponibilidade e da homologação dos contratos no Java |
| G-04 | UI tem busca/ordenação/filtros globais locais; REST possui paginação e filtros de pai específicos | Negociar suporte no serviço ou limitar explicitamente o escopo, sem resultado global fictício |
| G-05 | Demos MCP usam 10 nomes; Java expõe 17, com parâmetros e tipos divergentes | Adapters e schemas descobertos; mapeamento em [MCP](contracts/mcp-server.md) |
| G-06 | UI fala em conexão/inicialização; suíte usa revisão transitória `2026-07-28` com `server/discover` | Não implementar `initialize`/sessão legados como requisito da baseline |
| G-07 | Agente aceita `Session-Id` arbitrário, não o devolve quando gerado e usa memória em processo sem política de TTL/ownership | BFF controla vínculo anônimo/conversa; definir armazenamento, retenção e isolamento antes de exposição pública |
| G-08 | Snapshot é leitura atual; atualização vetorial somente no startup e sem API de status/refresh. Memórias antigas podem conservar fatos | Gate de revogação/publicação; não prometer atualização imediata nem habilitar sincronização fictícia |
| G-09 | RAGAS não localizado nas revisões permitidas | Encerrado por decisão de escopo em I-01. Preservar referências e avaliações existentes |
| G-10 | LLM/embeddings têm timeout de 360s por chamada; host/deadline global do BFF não definido | Homologar budgets e comportamento de resultado desconhecido; não somar timeouts ingenuamente |
| G-11 | Sem contratos de fontes globais/download, histórico de snapshots, publicação, refresh RAG ou histórico/exclusão de chats | Manter ações condicionais; registrar demanda de backend em fases próprias |
| G-12 | Quarkus 4.0.1/Jackson novo no Knowledge e 3.40.1.1 no MCP/AI; seed não contém reconciliações administrativas históricas | Testar wire real e catálogo sintético/versão de dados; não alinhar versões nem seed automaticamente |

## Evidência e limites da Fase 0

Foram inspecionados Resources, DTOs, Tools, Services/policies relevantes, configurações, POMs, documentação e testes. Declarações de schema no código não equivalem a OpenAPI/JSON Schema gerado por uma instância em execução. As contagens de testes e homologações dos READMEs Java são históricas e são identificadas como tal no plano de testes; não foram reexecutadas nesta Fase 0.

Context7 estava indisponível entre as ferramentas da sessão. Foram consultados os guias distribuídos com o Next.js instalado, a especificação oficial MCP correspondente à revisão observada e referências OWASP. A validação documental conferiu links locais, 79 links de fontes fixadas, as quatro referências e JSONs, além de escopo do diff e ausência de atribuições semelhantes a credenciais nos novos documentos. Resultado em [phase-0-validation.json](phase-0-validation.json). Build, testes Java e navegador não foram repetidos: não há alteração de código ou interface a validar nesta fase, e essas execuções não comprovariam os contratos ainda não integrados.

Não houve chamada de negócio, Login real/adicional, mutação, instalação, alteração de `src/`, execução de backend, migração, modificação do Design System ou das animações. Dados de configuração sensíveis não foram copiados. A documentação é base para incrementos futuros e não autoriza deploy.
