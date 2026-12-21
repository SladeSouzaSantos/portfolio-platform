# I-10 · Limites de acesso do Portfolio AI público

## Contrato reutilizável

O Next.js compõe a interface e aplica a política da fronteira. O Portfolio AI Java preserva LangChain4j, System Messages, guardrails, chamadas MCP, recuperação PGVector, embeddings e memória. A [revisão fixada do contrato](contracts/portfolio-ai.md) expõe `POST /portfolio` com pergunta em texto, máximo de 4.000 unidades UTF-16 e resposta completa em `text/plain`. `Session-Id` seleciona a memória de janela de 20 mensagens. O recurso não comprova a identidade nem a propriedade do ID. Não há streaming, fontes estruturadas, histórico remoto, confirmação de cancelamento, TTL de memória ou chamada de exclusão no contrato observado.

A validação de entrada barata ocorre antes do agente. Os guardrails de entrada e saída, inclusive reprompts, adicionam avaliações e custo. Os timeouts observados de 360 s por chamada de modelo e de 30 s por Tool são limites de dependência. Falta um orçamento cumulativo que cubra geração, validações, Tools, tokens e trabalho após desconexão. Mapear erros pelo código seguro do BFF. A resposta 400 do Java pode representar entrada inválida ou política. O Java não publica um código de erro estável por causa. Validar correlação entre serviços, sem registrar pergunta, resposta, memória ou credenciais.

## Auditoria de corpus e recuperação

Auditoria em 20/12/2026. Inspeção somente leitura no AI `b2bb933`, MCP `3ded6b0` e Knowledge `101ade3`. O snapshot `/api/v1/knowledge/documents/snapshot` deriva do catálogo relacional completo. O [contrato do Knowledge](contracts/knowledge-service.md) e as [evidências anteriores](evidence/i07-public-dashboard-dev.md) distinguem essa superfície interna das projeções públicas do Studio. O snapshot não é uma cópia literal dos 47 arquivos internos. O gerador percorre entidades, notas e relações. Ele já exclui determinados caminhos e links brutos. Ainda inclui detalhes técnicos, revisão, estado de verificação, evidência categorizada, IDs de relações e campos de registros associados sem aplicar as aprovações das projeções públicas.

O mapper leva conteúdo e metadados ao índice. O retriever filtra pela geração publicada e pode recuperar até 20 segmentos. `visibility` em projetos descreve o código-fonte. Mesmo que todos os projetos estejam publicados no Studio, isso não aprova o resumo técnico, as notas ou os vínculos da versão interna. Um filtro sobre IDs ou sobre `visibility` dos vetores internos também pode deixar relações privadas em chunks de entidades associadas. O snapshot e os chunks internos podem chegar ao contexto do modelo antes de uma validação de saída. Instruções e guardrails permanecem controles complementares.

Os dois PostgreSQL foram consultados por agregações em transações READ ONLY. Nenhum texto, ID, hash ou caminho foi extraído. A geração ativa do Vector confirmou a composição abaixo.

| Tipo | Documentos | Chunks |
|---|---:|---:|
| Perfil | 1 | 4 |
| Projetos | 28 | 96 |
| Experiências | 4 | 15 |
| Formação | 9 | 21 |
| Cursos | 130 | 130 |
| Trilhas | 6 | 27 |
| Competências | 110 | 140 |
| Tecnologias | 89 | 97 |
| Relações semânticas | 15 | 15 |
| **Total** | **392** | **545** |

O banco do Knowledge confirmou 28 de 28 projetos na projeção pública e zero fontes e documentos públicos, com 47 documentos de origem. As evidências já homologadas identificam 4 experiências, 9 formações, 130 cursos, 6 trilhas, 106 competências, 87 tecnologias e 467 relações públicas. São totais com semânticas diferentes. A relação conceitual indexada e a associação aprovada no Studio têm origens distintas. As permissões verificáveis continuam nas projeções públicas, com lista explícita de campos, recorte de vínculos e filtro antes da paginação. A auditoria não homologa conteúdo de cada chunk para exposição.

## Tools disponíveis no consumidor interno

O `@McpToolBox("portfolio-server")` aponta ao catálogo interno. A tabela cobre as 17 Tools anunciadas e seus caminhos de dados. As condições abaixo devem ocorrer antes da entrega ao modelo. Consulte o [contrato MCP](contracts/mcp-server.md).

| Tool | Retorno observado e risco |
|---|---|
| `listProjects` | IDs, nomes, categorias, tecnologias e visibilidade do catálogo interno. Aplicar projeção pública por registro e relação |
| `findProjectsByTechnology` | Resumos filtrados pela associação interna. Filtrar após restringir a origem às associações públicas |
| `findProjectsByCategory` | Resumos filtrados por natureza interna. Usar categoria aprovada e registros publicados |
| `getProjectDetails` | Descrição, papel, tipo e links, incluindo demo. A política do repositório suprime certos links privados, porém ainda faltam aprovação dos campos e negação por objeto |
| `listExperiences` | Organização, cargo, períodos e estado observado. Usar a projeção dos vínculos autorizados |
| `findExperiencesByTechnology` | Vínculos segundo tecnologia do catálogo interno. Limitar antes do filtro às relações públicas |
| `getExperienceDetails` | Descrição, áreas, tecnologias, IDs de projetos e URL de origem. Bloquear vínculos, IDs e evidências sem aprovação |
| `calculateExperienceDuration` | Meses, anos, IDs de vínculos e limitação metodológica. Totais podem revelar períodos restritos. Exigir recorte aprovado e recomputar sobre vínculos públicos |
| `listEducations` | Nome, instituição e status do catálogo interno. Preservar status de conclusão e aplicar publicação |
| `findEducationsByStatus` | Resumos filtrados por status. Aplicar filtros e totais apenas ao recorte público |
| `getEducationDetails` | Situação, emissor, datas, evidência, competências e limitações. Projetar somente campos e vínculos aprovados |
| `listCourseTracks` | IDs, foco e contagens por trilha interna. Calcular totais do recorte público |
| `listCompletedCourses` | Cursos por trilha, verificação, carga e competências. Excluir evidência e afirmações de certificação sem aprovação |
| `countCompletedCourses` | Contagem global interna. Calcular exclusivamente sobre cursos publicados |
| `getCompletedCourseStatistics` | Totais e distribuição por provedor e trilha interna. Recalcular sobre projeção pública e impedir enumeração |
| `listSkills` | Nomes marcados como catalogados internamente. Usar competências associadas ao perfil e publicadas |
| `getSkillEvidence` | Referências por IDs de vínculos, projetos, formações e trilhas. Exigir aprovação do item, da relação e da entidade relacionada |

## Estratégia proposta

1. Reusar as projeções públicas do Knowledge como fonte exclusiva, com identidade de serviço e permissões de leitura próprias. Restringir projeção por campo, relação, detalhe e agregados. Iniciar pelo subconjunto dos projetos e cursos já aprovados. Se houver Tools públicas, expor apenas operações explicitamente revisadas por meio de um consumidor próprio, com negativas para IDs não publicados. O agente interno e as 17 Tools existentes permanecem em seu recorte atual.
2. Avaliar o primeiro perfil público com recuperação estruturada de projeções públicas no Java. Manter RAG interno íntegro. Esse recorte reduz ingestão inicial e permite provar privacidade e retirada de publicação antes da geração com corpus público.
3. Para recuperação vetorial pública, gerar documentos novos somente das projeções autorizadas. Separar índice, geração, manifesto, credenciais e memória. Vincular cada documento à revisão de publicação e ao conjunto de campos e relações aprovados. Filtrar obrigatoriamente pela geração pública ativa e negar respostas e caches de revisões retiradas enquanto a atualização está pendente. Um filtro de visibilidade em corpus misto só seria viável com projeções distintas e autorização verificada por chunk. Não há esses requisitos no índice atual.
4. Homologar com canários sintéticos em conteúdo, relações, agregados, histórico e Tools. Cobrir ausência de autorização, revogação, concorrência, resposta atrasada e tentativa de acesso direto. A aprovação das projeções para o Studio precede a revisão específica de uso pelo modelo e pelo provedor.

O primeiro recorte de recuperação estruturada foi autorizado para TEST. Consulte [evidências das duas Tools públicas de projetos](evidence/i10-public-projects-java-test.md) e [próximo recorte de RAG público segregado](portfolio-ai-public-rag-plan.md). O corpus interno e seu manifesto de referência permanecem preservados.

## Sessão anônima proposta

- Emitir segredo opaco rotacionável, em cookie próprio de HTTPS com Secure, HttpOnly, SameSite e escopo de host. Conferir origem e tipo de requisição. Usar um store compartilhado server-side com associação entre visitante, conversa e Session-Id gerado pelo BFF. O navegador recebe somente o handle da conversa e o BFF verifica ownership em toda operação. Separar o cookie e o store administrativo do Keycloak.
- Dedicar uma conversa por contexto da interface. Permitir conversas independentes em abas do mesmo navegador. Preservar a chave Java durante a conversa ativa e aposentar a chave ao iniciar outra, revogar, expirar ou perder certeza da execução. Propor 30 min de inatividade e 2 h absolutas como ponto de partida para revisão, com limpeza da memória no Java e política de retenção verificável. A janela de 20 mensagens controla o contexto do agente e não implementa expiração nem limpeza.
- Aplicar no servidor uma geração por conversa e quotas por sessão, contexto de rede e capacidade global. Propor 12 turnos por conversa para avaliação. Usar contadores compartilhados e limite de custo cumulativo antes da chamada, incluindo tokens, Tools e reprompts. Confirmar rate limit, orçamento diário, retenção, boa experiência sob NAT e recuperação com concorrência real. Suspender admissão em falha de capacidade, guarda ou store. Evitar replay automático de chamadas incertas.
- Preservar o histórico visual em memória da página no recorte inicial. Parar a espera descarta o retorno local. Uma política de memória remota e prazo de execução verificáveis continuam pendentes. Evitar persistir perguntas e respostas em logs ou armazenamento do navegador.

O primeiro laboratório usou cookie efêmero, store em memória, limites curtos e respostas determinísticas. O [segundo ensaio](evidence/i10-anonymous-sessions-test.md) usa HTTPS, mTLS, PostgreSQL descartável e uma janela LangChain4j compartilhada por duas réplicas Java e BFF. O ensaio cobre descarte lógico após expiração, revogação e troca da revisão simulada. Contrato de publicação com o Knowledge real, retenção física e orçamento com quotas entre os serviços seguem para revisão.

A configuração aprovada para o [ensaio de quotas](evidence/i10-quotas-test.md) substitui a proposta inicial de turnos por conversa. O máximo é de três conversas ativas e 24 turnos admitidos por sessão. O ensaio prova a reserva e a contabilização simulada entre réplicas. Tarifário real, quotas de rede e validação com executores reais seguem para revisão.

## Checkpoint para DEV

Aprovar o recorte e as mudanças Java para fronteira autenticada do BFF, origem e geração públicas, Tools de menor privilégio, TTL/limpeza da memória, budgets e códigos de erro estáveis. Homologar primeiro com fixtures e verificações de corpus sintético, seguidas de autorização explícita para inferência e custos reais. O G-01 administrativo segue aberto no I-03/I-09. O visitante do Portfolio AI terá política própria de sessão e acesso a dados.
