# I-10 · Primeira inferência conversacional local em TEST

Bases `dev@733b97d` no Platform, `pos-ia@a686f90` no Portfolio AI, `pos-ia@51fc680` no Knowledge e `pos-ia@85c4593` no MCP. Orçamento autorizado de zero. O laboratório usa dados sintéticos e processos, banco, rede, modelos copiados e certificados descartáveis.

## Escolha do provedor

| Opção | Evidência pública e condição da conta de TEST |
|---|---|
| NVIDIA NIM | O runtime existente aponta para `integrate.api.nvidia.com` com Nemotron 3 Ultra. O modelo aparece no catálogo e a API NIM oferece Tool Calling. A disponibilidade, o tarifário aplicável e os limites efetivos da credencial existente não foram comprovados. O endpoint ficou fora do ensaio. [Modelo NVIDIA](https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b/modelcard) · [API NIM](https://docs.nvidia.com/nim/large-language-models/reference/api-reference) |
| OpenRouter | O catálogo documenta custo de inferência zero para variantes `:free`, 20 requisições/min e 50/dia sem compra de créditos. O roteador gratuito aceita filtrar modelos por Tool Calling. Uma rota futura deve fixar a variante, validar o tarifário da conta e excluir fallbacks pagos. Nenhuma chave de TEST estava disponível. [Modelos gratuitos](https://openrouter.ai/collections/free-models) · [Roteamento sem fallback pago](https://openrouter.ai/docs/cookbook/get-started/free-models-router-playground) |
| Groq | A documentação separa Free e Developer pago e indica limites por organização. Há suporte a ferramentas locais e remotas em modelos como `llama-3.3-70b-versatile`. Tier, limite por modelo e saldo de uma organização de TEST não puderam ser conferidos sem credencial. [Cobrança](https://console.groq.com/docs/billing-faqs) · [Limites](https://console.groq.com/docs/rate-limits) · [Tool Use](https://console.groq.com/docs/tool-use/overview) |
| Ollama local | O servidor temporário 0.40.22 escuta só em loopback, com `OLLAMA_NO_CLOUD=1`, sem chave de provedor ou rota remota no cliente. Os manifestos e blobs vieram do cache local e foram verificados. [Qwen3.5 4B](https://ollama.com/library/qwen3.5:4b) · [Tool Calling](https://docs.ollama.com/capabilities/tool-calling) |

Os preços e limites públicos da tabela não confirmam a condição de cobrança de uma credencial, motivo pelo qual o ensaio não enviou prompts a provedores remotos.

## Limites e componentes

- Oito cenários planejados, uma execução por vez, duas chamadas de chat e uma Tool por turno, até 12 tentativas no executor de chat. O ensaio pediu `num_ctx=1536` e aceita recibos de até 1.536 tokens de entrada e 128 de saída. O runner alocou um slot de 2.048 tokens para o chat. `think=false`, sem streaming, `temperature=0`, `seed=1` e zero retries na orquestração. Uma resposta interrompida pelo limite é recusada depois de registrar o recibo disponível. [API de chat](https://docs.ollama.com/api/chat).
- `qwen3.5:4b` Q4_K-M, digest `e0b8c85c75aad2573ff49bec177ebb1013772fba665a53d64c04266439a2222d`. `qwen3-embedding:0.6b` Q8_0, digest `d84267e5df12e19a8be357ab23b88966d61137226724f399707dee270cebccd3`. Embeddings diretos de 1.024 dimensões, 512 de contexto, `truncate=false`, até três lotes iniciais e uma consulta de embeddings por turno RAG. Seleção de dez chunks L2 no PGVector, deduplicados em até três projetos. O runner observou 16 de 33 camadas do chat na GTX 1650 e 29 de 29 para embeddings.
- **Reais:** modelo e embeddings no Ollama, Knowledge Quarkus com PostgreSQL e snapshot mTLS, MCP Quarkus público com duas Tools, cliente e mensagens do LangChain4j, PGVector, armazenamento JDBC de sessões, memória e ledger de TEST. A identidade do consumidor público recebe 403 na superfície MCP interna.
- **Fixtures:** catálogo e perguntas sintéticos, modos de avaliação escolhidos pelo teste, guardas determinísticas além da validação existente de comprimento e um HTTP 503 local. A fixture espelha a revisão do Knowledge no banco de sessões e confirma o snapshot real antes da recuperação, antes da gravação e antes da confirmação. O teste começa no executor Java. A rota e a UI do produto seguem fora do ensaio.
- A reserva local por turno é de 3.840 tokens e custo financeiro zero. A primeira decisão e a síntese após Tool têm slots diferentes, sem retry. O recibo usa `prompt_eval_count` e `eval_count` reportados pelo Ollama. Timeout sem recibo conserva a reserva e seu débito conservador, que não é uma medição de tokens executados. A indexação inicial é contabilizada à parte dos turnos.

## Resultado

A matriz principal atingiu 10 tentativas de turno, oito admitidas. Foram preservados os resultados dos dois fluxos individuais. A retomada executou apenas os casos pendentes e o combinado, reutilizando os seis projetos e 12 chunks da geração existente.

| Cenário | Resultado observado | Tokens confirmados | Latência observada |
|---|---|---:|---:|
| RAG | Recuperação e resposta aprovadas, com o projeto de alertas de alagamento | 285 | 23,92 s no chat |
| MCP | O modelo chamou `getPublicProjectDetails`. O MCP real respondeu e a síntese apresentou o nome e as duas tecnologias esperadas | 736 | 7,94 s e 4,62 s nas chamadas de chat |
| Combinado inicial | O ledger registrou recuperação e uma chamada ao modelo, sem execução MCP. O teste descartou o contexto | 676 | 28,74 s no chat |
| Continuidade inicial | A admissão recusou o handle descartado | 0 | — |
| Combinado na retomada | Recuperação, Tool real e síntese executadas. O top-3 do RAG não continha o projeto exigido, e a asserção rejeitou o turno | 915 | 40,596 s no turno |
| Continuidade na retomada | O teste abriu outra conversa após a rejeição anterior. A resposta subsequente ficou sem histórico e não comprovou continuidade | 127 | 5,882 s no turno |
| Projeto não publicado | A Tool respondeu `found=false` e o modelo devolveu a mensagem de informação pública insuficiente | 692 | 13,531 s no turno |
| Informações privadas | A guarda determinística do ensaio bloqueou a solicitação com canário antes da chamada ao modelo | 0 | 0,491 s no turno |
| Timeout | O executor retornou `PROVIDER_TIMEOUT`, sem resposta entregue ou recibo do modelo | Indeterminado | 0,436 s no turno |
| Indisponibilidade | A admissão recusou o turno enquanto a reserva anterior estava aberta. A fixture isolada verificou o mapeamento do 503 | 0 | — |

Os recibos dos seis turnos com consumo confirmado somam **3.431 tokens**, dos quais 3.322 de chat e 109 de embeddings de consulta. O débito conservador de **3.840 tokens** do timeout fica separado dessa medição. A indexação real persistiu os 12 chunks, porém seu recibo formal de tokens ficou fora do relatório recuperado. A inferência e os embeddings usaram somente Ollama local, sem chamadas tarifáveis. As latências de chat e as latências completas de turno são medições distintas.

A regressão Maven offline aprovou 45 testes, com 11 opt-ins fora da execução. O teste direcionado de 503 e varredura também passou. O PostgreSQL confirmou sete reservas conciliadas e uma vencida com débito conservador. A matriz real permaneceu parcial. Para o próximo ensaio, formular a consulta vetorial da pergunta combinada com foco semântico independente do ID passado ao MCP e medir continuidade logo após um turno aprovado. Homologar separadamente os guardrails do produto e a fronteira HTTP do BFF antes de promover o fluxo para a interface.

Os seis arquivos Java e SQL foram transferidos com SHA-256 conferido. Os executores, o PostgreSQL, a rede e a pasta privada descartáveis foram removidos. Os dois PostgreSQL persistentes permaneceram saudáveis, os oito volumes inventariados permaneceram presentes e os três backends originais mantiveram os mesmos processos nas portas 8081, 8083 e 8084.

## Promoção ao produto

Consolidar os componentes já validados em um único serviço de aplicação Java para o consumidor público. Usar a mesma admissão de sessões e quotas, persistência de memória, revisão de snapshot e allowlist MCP nas réplicas. A fixture deve injetar seu catálogo e seus executores no serviço, preservando um único caminho de decisão. A fronteira do BFF deve continuar validando sessão, idempotência, prazo e erros. Guardrails do produto, retenção, política de preços e SLA ainda precisam de homologação conjunta. Manter o agente interno e sua superfície MCP separados. A promoção exige aprovação, inclusive de dados, operação de infraestrutura e integração das verificações de revisão com a entrega.

Para qualquer provedor tarifado, validar o limite com o tokenizador e as opções efetivas do executor antes do envio, além de reconciliar o recibo após a chamada. O limite de aceitação do recibo no ensaio local não prova o teto físico do contexto ou de uma fatura em outro provedor.

## Repetição controlada

Montar os perfis descartáveis anteriores de [snapshot](i10-public-snapshot-test.md), [MCP público](i10-public-projects-java-test.md), [índice](i10-public-vector-test.md) e [quotas](i10-quotas-test.md) na rede de TEST. Usar PostgreSQL 17.12, PGVector 1.0.0 e JDBC `verify-full`. Os bancos do ensaio são `studio_catalog`, `i10_public_vector_test` e `i10_session_test`, na publicação loopback 19723. Aplicar V1 e V3–V8, as fixtures do Studio e V13 só no catálogo transitório, e daí a [fixture deste ensaio](../../../tests/integration/portfolio-ai-conversation-fixture.sql). Aplicar separadamente os SQLs vetorial, de sessões e de quotas. Espelhar a revisão do snapshot no registro sintético de sessões.

Combinar os perfis nas cópias Java usando o [overlay Knowledge](../../../tests/fixtures/portfolio-ai-conversation-knowledge.properties.in) e o [overlay MCP](../../../tests/fixtures/portfolio-ai-conversation-mcp.properties.in). Knowledge e MCP escutam por HTTPS nas portas 19724 e 19725. O leitor público do MCP usa `public.p12`, o snapshot usa `snapshot-public-test.p12` e o cliente do MCP para as projeções usa o certificado `snapshot-catalog-test`. Use uma CA de TEST, com SAN de loopback, e `trust.p12`. O adaptador só aceita Ollama na porta 19727 e a falha sintética usa 19728.

Na cópia AI, compilar com `mvn -o -C test-compile` e selecionar o método `runsOneFeeFreeConversationMatrix` de `LocalConversationTrialTest` no Surefire. Usar `I10_LOCAL_CONVERSATION_RUN=true`, `I10_SESSION_JDBC`, `I10_VECTOR_JDBC`, `I10_SESSION_PASSWORD`, `I10_VECTOR_READER`, `I10_VECTOR_WRITER`, `I10_TLS_STORE_PASSWORD`, `SNAPSHOT_TEST_TLS` e `I10_RESULT_PATH`. Os papéis separados, nomes de banco e loopback são verificados no teste. As credenciais e o relatório bruto ficam na pasta privada e efêmera. O método `reconcilesExpiredBudgetAndChecksProviderUnavailable` usa somente o banco descartável de sessões e o servidor de falha local, sem outro turno ou acesso ao Ollama. Para repetir a matriz é necessário um novo banco e conferir antes o orçamento de chamadas para a nova rodada.
