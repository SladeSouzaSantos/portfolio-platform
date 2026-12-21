# Contratos observados — Portfolio AI

Referência: `pos-ia`, commit `b2bb933eb5faaeabddd8d605744aed8a58c30a64`. Java 25, Quarkus 3.40.1.1, LangChain4j, PGVector, embeddings e ferramentas MCP. [Baseline e divergência RAGAS](../README.md).

## HTTP conversacional

Fonte: [PortfolioAgentResource](https://github.com/SladeSouzaSantos/portfolio-ai/blob/b2bb933eb5faaeabddd8d605744aed8a58c30a64/src/main/java/dev/ia/resource/PortfolioAgentResource.java).

| Item | Contrato observado |
|---|---|
| Operação | `POST /portfolio` |
| Request | `Content-Type: text/plain`; corpo é a pergunta, não JSON |
| Response | `text/plain`, resposta completa; não há streaming/DTO de referências |
| Continuidade | Header `Session-Id`, usado como chave da memória |
| Sem identificador | Gera UUID no serviço; o ID gerado **não é devolvido** na resposta |
| Validação | Não nulo/em branco; máximo 4000 unidades UTF-16, não tokens/bytes/caracteres Unicode percebidos |
| Autenticação | Não há autenticação/ownership no Resource observado |

| HTTP | Interpretação suportada |
|---|---|
| 200 | Texto entregue; não certifica factualidade ou groundedness |
| 400 | Pergunta vazia ou bloqueada pela política; o status sozinho não diferencia ambos |
| 413 | Limite da pergunta excedido |
| 502 | Saída não aprovada ou orçamento sequencial de Tools esgotado |
| 503 | Validação de segurança/saída indisponível |
| 500 | Falha inesperada, com referência de incidente segura |

Não há Problem Details ou código estruturado estável por razão nesse endpoint. Não inferir códigos pelo parsing frágil de mensagens localizadas. O BFF poderá validar branco/limite antes da chamada, preservar status e apresentar uma mensagem segura mais geral quando a causa exata não estiver estruturada. 429 e 504 podem ser políticas futuras da fronteira, mas não são contratos atuais do Resource.

## Sessão e memória

[ChatMemoryConfig](https://github.com/SladeSouzaSantos/portfolio-ai/blob/b2bb933eb5faaeabddd8d605744aed8a58c30a64/src/main/java/dev/ia/config/ChatMemoryConfig.java) usa InMemoryChatMemoryStore e janela configurada de 20 **mensagens**, não turnos. Mesma chave continua o contexto; nova chave começa outro. Não há TTL explícito, persistência de histórico, API de listar/recuperar/apagar conversas, vínculo com usuário, endpoint de cancelamento ou prova de exclusão.

O BFF deve gerar a chave upstream e vinculá-la a uma conversa permitida de uma sessão anônima/administrativa, com store/TTL decididos. Não aceitar Session-Id arbitrário do navegador, reutilizar chave entre usuários ou derivá-la de nome/e-mail. Cookie administrativo e chave de memória são conceitos separados. O modo anônimo precisa de vínculo próprio, limites de quantidade e isolamento por conversa/aba conforme a política aprovada.

Uma geração em andamento por conversa deverá ser imposta no servidor e refletida na UI; o botão desabilitado sozinho não evita duas abas/replays. Em desconexão ou deadline, a execução Java pode continuar e alterar memória. Não repetir automaticamente a pergunta; uma resposta atrasada não pode aparecer em outra conversa. “Nova conversa” não é exclusão da memória remota anterior.

Sem store compartilhado e política de afinidade, múltiplas instâncias do agente/BFF não preservam necessariamente contexto. A documentação do agente considera uma única instância ativa; isso é limite de deploy, não autorização para confiar em memória global de um processo Next.js em produção.

## RAG, ferramentas e dependências

O AI Service integra prompt, guardrails, recuperação vetorial e `@McpToolBox("portfolio-server")`. Dados e ferramentas são externos ao navegador. A política local barata valida antes do AI Service; a recuperação pode acontecer antes da classificação semântica de entrada. Guardrails não substituem autorização nem garantem que todo custo seja evitado.

O snapshot do Knowledge é validado por identidade, esquema e hashes. SyncPlan/RemoteIngestion/PgVectorIndex aplicam diferença de documentos/pipeline, preservam embeddings inalterados, usam lock/transação e publicam geração após commit. Falha de escrita mantém a geração anterior; falha de origem no startup impede inicialização operacional. Fonte: [RemoteIngestion](https://github.com/SladeSouzaSantos/portfolio-ai/blob/b2bb933eb5faaeabddd8d605744aed8a58c30a64/src/main/java/dev/ia/rag/remote/RemoteIngestion.java), [PgVectorIndex](https://github.com/SladeSouzaSantos/portfolio-ai/blob/b2bb933eb5faaeabddd8d605744aed8a58c30a64/src/main/java/dev/ia/rag/sync/PgVectorIndex.java) e [homologação](https://github.com/SladeSouzaSantos/portfolio-ai/blob/b2bb933eb5faaeabddd8d605744aed8a58c30a64/docs/HOMOLOGACAO-END-TO-END.md).

Sincronização ocorre somente no startup, sem refresh, status de ingestão ou notificação de catálogo expostos. Defaults observados: dimensão 1024, recuperação até 20 segmentos, splitter 1000 caracteres/150 de overlap e revisão de pipeline explícita. O BFF não modifica esses parâmetros, não recalcula hashes como prova de autorização e não acessa tabelas vetoriais. O corpus e as memórias precisam de política pública consistente antes da disponibilização.

Timeouts de inferência/embedding são 360s por chamada; Tool execution no cliente MCP é 30s, REST do snapshot usa connect 1000ms/read 15000ms. Guardrail pode solicitar reprompt. Não há um deadline global de chat confirmado por esses números: hosting, proxy, concorrência e budgets precisam de homologação conjunta.

## Mapeamento para a conversa existente

| Demonstração | Integração futura |
|---|---|
| Apenas pergunta ilustrativa exata tem resposta | Pergunta validada de até 4000 unidades; adapter para texto, sem reutilizar regra mock de igualdade |
| CareerResponse com títulos/listas/itens tipados | Resource devolve texto. Usar inicialmente texto seguro; conteúdo rico depende de parser/sanitização aprovado, sem fabricar seções/citações |
| Mensagens e Nova conversa em memória React | Estado visual local continua separado da memória Java; propriedade de conversa definida no BFF |
| Cópia do objeto demonstrativo completo | Cópia do texto integral recebido/autorizado, inclusive durante animações |
| AssistantProcessing/espera prolongada preparados | Ativar somente a partir de estado assíncrono real; não atribuir etapas RAG/Tools ou porcentagem fictícia |
| Ausência de histórico e streaming reais | Continuam fora do contrato; não inventar endpoints para satisfazer a apresentação |

Respostas/links do modelo são dados não confiáveis. Não executar HTML/código nem carregar imagens externas automaticamente. A interface aprovada não será redesenhada para acomodar um formato fictício nesta fase.

## I-10 · Conversa em TEST

O [ensaio](../evidence/i10-chat-trial.md) liga o compositor e o histórico visual ao adapter I-05.3 com transporte em memória. O handler pertence à fixture e recebe um handle opaco de conversa. O adapter emite separadamente um Session-Id para o Java. O painel renderiza texto integral e mostra correlação, sem blocos de citações ou metadados inventados. Fechar ou interromper uma espera aposenta o vínculo de TEST. A interface descarta respostas tardias e um erro de desfecho incerto exige Nova conversa antes de enviar outra mensagem.

A [auditoria](../portfolio-ai-public-i10.md) mostra a diferença entre o corpus interno e as projeções públicas. Sessão anônima distribuída, autorização no AI, recuperação pública, privacidade das Tools, TTL/limpeza da memória, orçamento cumulativo e contrato de erros ainda precisam de aprovação e verificação integrada.

## I-10 · Sessão anônima compartilhada em TEST

O [ensaio de sessões](../evidence/i10-anonymous-sessions-test.md) monta uma fronteira HTTPS exclusiva da fixture, sem Keycloak. O cookie opaco identifica o visitante. O BFF deriva seu digest e chama a autoridade Java usando mTLS. O PostgreSQL do ensaio verifica dono, TTL e ticket em operações de conversa entre réplicas. Uma reserva só é concluída para o BFF se a revisão e o prazo ainda estiverem vigentes. A rotação de conversa e a revogação excluem a memória compartilhada. A revisão do snapshot e as respostas são determinísticas em TEST. O contrato legado `POST /portfolio` e a memória do agente interno permanecem com suas configurações atuais.

O [recorte de quotas](../evidence/i10-quotas-test.md) vincula a chave idempotente do navegador ao visitante e à conversa. A admissão no Java registra, em uma única transação, a reserva de tokens e custos e o ticket da conversa. As etapas têm recibos distintos, e uma reserva de desfecho incerto conserva o teto debitado quando expira. O BFF entrega 429 sem detalhes contábeis e preserva `Retry-After` validado nas janelas de taxa e de orçamento global. A política é exclusiva das fixtures e o legado `POST /portfolio` do produto mantém seu contrato.

## I-10 · Recuperação estruturada de projetos em TEST

O contexto público usa o cliente Streamable HTTP do LangChain4j e exige exatamente as duas Tools do servidor MCP público. Um modelo determinístico escolhe uma Tool e recebe o resultado validado por uma única execução. A segunda resposta não oferece Tools. A separação desse contexto mantém fora dele o retriever, a memória e o cliente MCP do agente interno. O endpoint conversacional existente e o adapter I-05.3 permanecem com seus contratos. Uma futura ligação ao BFF depende de rota autenticada própria, política de sessão e memória e prazos e quotas distribuídos. Consulte [evidências](../evidence/i10-public-projects-java-test.md) e [proposta de RAG público](../portfolio-ai-public-rag-plan.md).

## I-10 · Validação do snapshot público

O consumidor Java de TEST lê apenas o [snapshot de projetos públicos](public-project-snapshot.md) por HTTPS com mTLS. Verifica o contrato, a proveniência, os hashes e o ETag. Revalida o snapshot por HEAD e `If-Match` antes do uso. Uma versão obsoleta ou origem indisponível bloqueia o uso dos dados. O ensaio vetorial reutiliza esse cliente com manifesto, credenciais PGVector e contexto próprios. O agente interno e o contrato HTTP conversacional permanecem separados desse ensaio. [Plano e limites de consistência](../portfolio-ai-public-rag-plan.md).

O benchmark do índice público usa apenas `/api/embed` do Ollama temporário e conserva dimensões e versão do modelo na configuração da geração. A avaliação usa a ordem dos 10 chunks do PGVector, com deduplicação por projeto, e compara consultas diretas e instruídas no mesmo índice. O resultado é específico aos projetos sintéticos de TEST e não expande a superfície HTTP de chat. [Evidências da recuperação semântica](../evidence/i10-public-semantic-test.md).

## I-10 · Inferência conversacional local em TEST

O [ensaio local](../evidence/i10-local-conversation-test.md) usa requisições e mensagens do LangChain4j, embeddings e chat reais no Ollama, PGVector, MCP público e a confirmação da revisão contra o Knowledge por mTLS. Uma chamada de decisão pode solicitar uma Tool permitida e a síntese tem recibo próprio, sem oferecer nova Tool. O ledger distingue consumo confirmado do débito conservador para timeout.

A [continuação](../evidence/i10-local-conversation-continuation-test.md) separou a consulta vetorial dos argumentos MCP e comprovou síntese combinada, continuidade e reconciliação idempotente, incluindo a contabilização de uma resposta descartada. A retirada real no Knowledge invalidou o snapshot antigo durante o turno. A fixture espelhou a revisão no banco de sessões, o executor recusou a entrega e removeu a memória antiga. O recorte HTTP a seguir valida a propagação no serviço consolidado. O contrato do produto `POST /portfolio` continua separado.

## I-10 · Serviço público com fronteira HTTP em TEST

`POST /api/portfolio-ai/chat` no Next aceita `open`, `reset`, `send`, `close` e `revoke`. `send` recebe `conversationId`, `turnId` e `question` e devolve somente `text` e `correlationId`. A identidade vem do cookie host-only protegido, e o handle de conversa precisa pertencer ao visitante. O BFF valida forma, origem e prazo e usa os códigos seguros existentes.

O Portfolio AI recebe os comandos do BFF exclusivamente por mTLS na rota `POST /api/v1/public-chat`. O primeiro passo de envio retorna 204 após reservar, processar, contabilizar e preparar a resposta. O passo de entrega consome o recibo vinculado a visitante e conversa após confirmar a revisão. Quotas, cancelamento, memória, guardrails e vigência são verificações Java. IDs usados no MCP e o texto enviado ao embedding seguem caminhos distintos. O corpus público contém somente projetos.

A rota fica desabilitada por padrão nas duas fronteiras. O Java requer o perfil de build `public-chat-test`, opt-in local e o certificado mTLS vinculado ao método e caminho. A interface usa o mesmo opt-in em TEST e renderiza texto e correlação. O turno combinado com modelo real pelo navegador ainda precisa passar dentro do prazo cumulativo. [Ensaio HTTP](../evidence/i10-public-chat-service-test.md) · [Ensaio de navegador](../evidence/i10-public-chat-browser-test.md)

## Testes e qualidade

**I-05.3.** O [adapter server-side](../../../src/server/portfolio-ai/chat.ts) devolve texto integral e mantém IDs distintos para a conversa e a memória Java. O vínculo local recebe a identidade que uma fronteira futura terá de validar no servidor. Os testes simulam dois usuários, duas conversas, TTL, capacidade, uma espera por conversa, timeout, cancelamento, erros e descarte de respostas tardias. Quando a execução remota fica incerta, o adapter aposenta o vínculo local e não reaproveita a chave da memória. A sonda real na 8081 confirmou `400` para pergunta vazia e `413` acima de 4.000 unidades UTF-16, antes do modelo. As respostas de sucesso foram simuladas.

**Interface do chat.** Fora do TEST habilitado, `DemoConversationFlow` apresenta a conversa ilustrativa. O componente integrado reaproveita composição, espera e cópia e renderiza a resposta como texto. O formulário permanece inativo até a hidratação. O cancelamento no BFF encerra a espera local e tenta descartar o turno correspondente. O contrato mantém a execução remota como incerta até confirmação.

Foram lidos testes de QuestionPolicy/guardrails, reprompt, falhas de execução, snapshot, plano incremental e banco vetorial. A suíte Python valida 400/413 sem chamar LLM por padrão; opções de smoke/inferência exigem escopo e custo próprios. O README relata 46 testes Java e resultados distribuídos históricos; não são execuções desta tarefa.

A homologação registra erros semânticos em respostas apesar dos checks técnicos aprovados. Juiz PASS, 200 HTTP ou hashes corretos não certificam factualidade. RAG está presente; RAGAS não foi localizado nas referências inspecionadas. Preservar dados/avaliações existentes e confirmar proveniência antes de estabelecer a baseline semântica ou adotar métricas novas.
