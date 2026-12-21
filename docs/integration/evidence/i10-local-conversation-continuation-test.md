# I-10 · Continuação da inferência conversacional local em TEST

Bases `dev@fa02df1` no Platform, `pos-ia@7df9c43` no Portfolio AI, `pos-ia@51fc680` no Knowledge e `pos-ia@85c4593` no MCP. Esta rodada retoma os critérios em aberto da [primeira inferência](i10-local-conversation-test.md). A matriz executa no Portfolio AI, com Java e PostgreSQL/PGVector descartáveis, catálogo sintético, mTLS e Ollama local. O BFF, a interface e os guardrails completos do produto ficam fora desta matriz.

## Diagnóstico e controles

O executor anterior enviava ao embedding toda a pergunta combinada. O texto incluía o ID `studio-test-02`, a instrução para chamar a Tool e uma referência breve ao projeto de alagamentos. A Tool consultava Ponte, enquanto a condição do RAG exigia Azimute no top-3. A rodada anterior recuperou `studio-test-06`, `studio-test-08` e `studio-test-07`. O teste rejeitou o turno por ausência de Azimute e descartou seu contexto, de modo que a pergunta seguinte chegou sem histórico.

Nesta rodada, o embedding recebe a consulta semântica já aprovada sobre alertar bairros quando o rio transborda. A decisão da Tool continua recebendo a pergunta combinada original e o mesmo argumento `studio-test-02`. O teste conserva os seis projetos sintéticos, o corpus com 12 chunks, os dois digests de modelos, a configuração do embedding direto de 1.024 dimensões, a distância L2, os 10 chunks candidatos, a deduplicação em até três projetos e os termos de aceite `azimute`, `ponte` e `postgresql`. A pergunta de continuidade continua exigindo histórico persistido e a resposta com `postgresql`.

Um turno por vez, até seis tentativas incluindo a negativa de readmissão. Até duas chamadas de chat e uma Tool em cada turno. Sem retries externos e sem provedores remotos. Os artefatos de modelo foram conferidos pelos mesmos digests do ensaio anterior. A reserva permanece em 3.840 tokens por turno, com slots distintos para embedding, decisão e síntese. A preparação vetorial é medida à parte.

## Resultado da matriz real

| Cenário | Evidência | Tokens confirmados | Tempo do turno |
|---|---|---:|---:|
| RAG + MCP | A busca ordenou Azimute, Ponte e `studio-test-08`. O modelo chamou `getPublicProjectDetails` para Ponte. A síntese satisfez os três termos de aceite originais. | 928 | 38,805 s |
| Continuidade | O turno imediatamente seguinte restaurou o histórico do PostgreSQL e respondeu PostgreSQL, sem uma nova recuperação ou Tool. | 230 | 6,597 s |
| Retirada em voo | O modelo gerou a resposta, e o executor gravou a memória provisória. A retirada de Ponte avançou a revisão de 1 para 2, reduziu a projeção de seis para cinco e fez o HEAD condicional do Knowledge retornar 412. Após propagar a revisão à fixture, o storage recusou a confirmação com 409. O descarte removeu a conversa obsoleta. | 157 | 5,311 s |
| Reuso da conversa retirada | A readmissão do handle anterior foi recusada com 404 antes de qualquer novo consumo. | 0 | — |

O ensaio direcionado passou com três turnos admitidos, quatro chamadas de chat e uma tentativa adicional bloqueada. A primeira resposta trouxe o projeto exigido com a alteração da consulta e os controles de recuperação preservados. A comparação usa a evidência histórica da consulta combinada e uma nova geração do mesmo catálogo sintético. Ela identifica o efeito observado neste caso e não estima ganhos gerais de qualidade.

O Ollama informou **1.315 tokens de turno**, com 1.292 de chat e 23 da consulta de embeddings. A preparação do índice consumiu mais **133 tokens de embedding**, separados do ledger de turnos, em 4,683 s na chamada ao Ollama. Foram **1.448 tokens medidos no total**, com custo de provedor de R$ 0. Cada turno reservou 3.840 tokens, e os valores finais do PostgreSQL foram 928, 230 e 157. Reaplicar os mesmos recibos e fechar as reservas de novo deixou os débitos idênticos, inclusive para a resposta descartada.

O índice físico permaneceu na revisão 1 durante a retirada. A matriz comprova a recusa do snapshot antigo e a invalidação da memória no ponto de entrega do executor. A retenção física dos chunks, a janela entre a confirmação remota e a entrega HTTP e o comportamento com réplicas dependem da integração de produto. O laboratório não entrega respostas a navegadores.

A regressão Maven offline aprovou 45 testes e deixou 13 opt-ins fora da execução. O método dirigido com inferência real passou separadamente. Os turnos individuais de RAG ou MCP, o benchmark semântico e os cenários de falha anteriores foram reaproveitados como evidência.

A conferência em leitura encontrou zero conversas, três reservas conciliadas e cinco registros na projeção da revisão 2. O teste Java foi transferido com SHA-256 conferido. Processos, banco, rede e pasta privada de TEST foram removidos. Os três listeners do DEV e os oito volumes inventariados permaneceram presentes, com os dois PostgreSQL persistentes saudáveis.

## Reprodução restrita

Montar as cópias, os perfis, HTTPS e os bancos efêmeros conforme a [primeira inferência](i10-local-conversation-test.md#repetição-controlada). Usar os mesmos modelos que constam naquela evidência. Criar dois papéis efêmeros adicionais para o ensaio. `i10_catalog_mutator` recebe apenas a leitura e atualização das colunas necessárias do projeto sintético autorizado. `i10_session_mirror` recebe acesso à única revisão do banco de sessões. Aplicar a [fixture de retirada](../../../tests/integration/portfolio-ai-conversation-withdrawal-fixture.sql) no catálogo descartável após preparar o banco de sessões. Fornecer as senhas em `I10_CATALOG_MUTATOR_PASSWORD` e `I10_SESSION_MIRROR_PASSWORD`. Configurar `SNAPSHOT_TEST_DB_URL` com o JDBC de catálogo descartável em `verify-full`.

Depois de compilar offline, selecionar somente `LocalConversationTrialTest#continuesRealConversationAndRejectsWithdrawnContext` no Surefire. Um executor por vez. A fixture sincroniza explicitamente a revisão do Knowledge com a sessão após a retirada. A renderização ao navegador, a propagação distribuída e o bloqueio de entrega após a última confirmação remota requerem homologação no produto.

## Promoção ao produto

1. Extrair do ensaio um serviço de aplicação público no Portfolio AI. Reutilizar a autoridade de sessão, a janela de memória, o ledger, a confirmação de snapshot e a allowlist MCP. Manter o limite da Tool no Java e o agente interno isolado. Injetar o catálogo e o executor da fixture nesse mesmo serviço nos testes.
2. Integrar a revisão do Knowledge à autoridade de memória sem o espelho manual do ensaio. Bloquear recuperação e entrega se a revisão estiver obsoleta ou indisponível. Medir a janela entre a última confirmação do Knowledge e a entrega HTTP e testar retirada em voo, troca de réplica e limpeza física com tempos observáveis.
3. Ligar o adapter I-05.3 à operação pública dedicada em TEST. Validar idempotência, prazo cumulativo, cancelamento, 429, indisponibilidade, revogação da sessão e catálogos JSON pelo BFF e navegador. Aplicar os guardrails do produto e provar que a interface não recebe detalhes privados ou respostas tardias.
4. Homologar política de retenção, orçamento global e preços efetivos do provedor antes de propor ativação. Para um provedor tarifado, verificar o teto antes da chamada e reconciliar recibos por etapa. Ativar em DEV somente após aprovação dos critérios e do procedimento de retorno.
