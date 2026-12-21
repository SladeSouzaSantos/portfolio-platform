# I-10 · Quotas e contabilização do Portfolio AI em TEST

Bases `dev@70a833a` no Platform e `pos-ia@2653e26` no Portfolio AI. O ensaio reaproveita o [laboratório de sessões](i10-anonymous-sessions-test.md) com dois BFFs, duas JVMs, PostgreSQL 17.12 em tmpfs, TLS no JDBC e identidade mTLS do BFF. As respostas, os tokens e os custos são simulados. Não há chamada a modelo, embeddings, MCP ou guardrails reais neste recorte.

## Política experimental

| Controle | Limite no SQL de TEST |
|---|---|
| Sessão e entrada | 30 minutos de inatividade e duas horas absolutas, três conversas ativas, 24 turnos admitidos no total e 4.000 unidades UTF-16 por mensagem, conforme o contrato do Java e do BFF |
| Taxa | Janela fixa de um minuto do relógio do banco. 20 criações de sessão globais, 60 envios globais e seis envios por sessão |
| Concorrência | Um ticket por conversa e até quatro reservas de execução simultâneas no laboratório |
| Tokens | 6.000 por sessão e 50.000 globais por hora de admissão UTC |
| Custo | 2.400 unidades simuladas por sessão e 16.000 globais por hora de admissão UTC. Nenhuma unidade representa preço real |
| Prazo cumulativo | 3.000 ms no BFF para corpo, admissão, etapas Java e confirmação da resposta. O Java recebe o saldo da operação. Há uma tolerância separada de 1 s para contabilização do trabalho já iniciado após o prazo, sem liberar novas etapas |

Limites de tokens e custo preservam capacidade para a **reserva inteira** de um turno. A troca de conversa mantém o contador de turnos da sessão. Novos cookies consomem a taxa de abertura, a taxa global de envio e o mesmo orçamento global. O HTTP 429 carrega `Retry-After` em segundos nos limites com fronteira conhecida de janela. O BFF aceita apenas o cabeçalho validado de um 429 mTLS correlacionado. Concorrência e tetos da sessão retornam 429 sem estimativa de recuperação. [HTTP 429](https://www.rfc-editor.org/rfc/rfc6585#section-4) · [Retry-After](https://www.rfc-editor.org/rfc/rfc9110#section-10.2.3).

## Reserva, execução e contabilização

O Java usa um bloqueio transacional do PostgreSQL para serializar admissão e alterações contábeis entre JVMs. Reserva, ticket de memória e incremento de turnos são confirmados juntos. A admissão soma os valores reservados dos turnos abertos e o valor debitado dos turnos encerrados. A chave idempotente do navegador é vinculada ao visitante autenticado e à conversa para formar o ticket privado. O reenvio da mesma chave nessa conversa, inclusive por outro BFF, recusa execução e débito duplicados. Uma nova chave representa uma nova tentativa e passa por todos os limites. Os contadores de taxa são confirmados antes da admissão para limitar pressão de tentativas válidas, inclusive quando outro limite recusa a execução. [Locks transacionais](https://www.postgresql.org/docs/17/explicit-locking.html#ADVISORY-LOCKS).

| Etapa | Teto em tokens / custo | Consumo simulado em tokens / custo |
|---|---:|---:|
| Guardrail de entrada | 20 / 8 | 12 / 5 |
| Embedding | 32 / 5 | 18 / 2 |
| Tool MCP | 0 / 5 | 0 / 3 |
| Modelo | 96 / 36 | 48 / 18 |
| Uma tentativa adicional do modelo | 96 / 36 | 48 / 18 quando explicitamente simulada |
| Guardrail de saída | 28 / 12 | 14 / 6 |
| Total | 272 / 102 | 92 / 34 sem retry e 140 / 52 com retry |

Cada chamada ocupa um slot único registrado antes de iniciar. O recibo idêntico pode ser reapresentado sem novo débito. A liquidação soma recibos completos. Uma queda entre início e recebimento, ou a perda da confirmação de uso, mantém a reserva até a reconciliação. Na expiração sem consumo verificável, o Java contabiliza uma vez o teto reservado. A revogação ou limpeza da memória não apaga a reserva nem o débito. O cancelamento para a espera do BFF, e o prazo impede etapas novas. Um executor já iniciado pode terminar depois disso.

O ledger do ensaio retém até cinco horas de janelas horárias para cobrir a sessão e a reconciliação, enquanto o expurgo opera. Guarda digests e identificadores de turno, contadores e estado. Perguntas, respostas, cookies e valores de tarifa de provedor ficam fora desse registro. A retentativa simulada tem slot próprio e não define política para retries de um provedor real.

## Evidências obtidas

| Controle | Resultado observado nas réplicas |
|---|---|
| Sessão e entrada | A quarta conversa, o vigésimo quinto turno após troca de conversa e a entrada acima de 4.000 unidades foram recusados. A mensagem de 4.000 unidades foi aceita |
| Taxa e concorrência | Esgotamento separado de abertura, envios por sessão e envios globais com 429 e `Retry-After`. Concorrência por conversa e global com 429 sem estimativa. Com orçamento para uma única reserva, a outra JVM não conseguiu admitir o segundo turno |
| Tokens e custos | Quatro negativas isoladas para tokens por sessão, custos por sessão, tokens globais e custos globais. Criar outro cookie não restaurou o orçamento global |
| Recibos, retries e replay | O consumo normal foi de 92 tokens e 34 unidades, e o retry simulado, de 140 e 52. O mesmo recibo e a mesma chave em dois BFFs não duplicaram débito. Reenviar o ticket antigo por mTLS também não abriu outro turno |
| Timeout e cancelamento | Desfecho incerto após o prazo. Cancelar a espera conservou a ocupação global enquanto havia trabalho pendente. A reserva foi reconciliada sem reaproveitar o ticket |
| Persistência e indisponibilidade | A revogação temporária de INSERT na tabela de reservas causou 503, com zero turnos e zero reservas. A falha posterior de UPDATE do recibo conservou a reserva e debitou o teto. A pausa do PostgreSQL bloqueou os envios e a retomada permitiu nova execução |
| Reinício | Uma JVM foi encerrada com o slot do modelo aberto. Após reinício no mesmo banco, a reserva de 272 tokens e 102 unidades foi contabilizada uma vez. Os três recibos confirmados e o slot incerto permaneceram distinguíveis. A primeira tentativa ultrapassaria a quota e recebeu 429. O replay permaneceu negado após reabrir margem para um novo turno |

A matriz de quotas passou em oito grupos. A regressão da fronteira HTTP de sessões passou em seis grupos. As suítes offline aprovaram 144 testes do BFF e 45 Java, com dez cenários Java opt-in fora dessa rodada. O benchmark semântico não foi repetido. O teste de reinício reiniciou um processo Java e a prova de indisponibilidade pausou o PostgreSQL efêmero. A matriz não inclui failover ou recuperação de backup do banco.

TypeScript, ESLint direcionado e `git diff --check` passaram. As duas JVMs, os BFFs, os certificados, a rede, o banco em tmpfs e os checkpoints privados foram descartados. Os bancos persistentes continuaram saudáveis com o inventário original de volumes. O corpus interno de 392 documentos e 545 chunks ficou fora do ensaio. O chat segue desabilitado em DEV e PROD e o G-01 permanece aberto.

## Promoção ao produto e primeira inferência

Estão em TEST o schema SQL, o ledger Java, a integração com a sessão e memória, o encaminhamento de 429 no BFF e a sonda de falhas. As classes Java ficam em `src/test`, e o Platform mantém a fronteira em `tests`. A promoção deve mover o ledger e seu repositório transacional para um único serviço de aplicação do Portfolio AI, protegido por identidade própria, e usar o mesmo caminho de admissão na futura rota, com uma migração aprovada. Reaproveitar o adapter BFF, a memória compartilhada e o contrato de erros e de correlação. As fixtures devem chamar esse mesmo serviço com executores e tarifário determinísticos. Evitar uma segunda regra independente no Next ou no agente.

Para uso real, conferir disponibilidade, preços versionados, limites por chamada, contabilização de tokens de entrada e saída, erros e idempotência de cada provedor. Conectar wrappers para embeddings, ferramentas, modelo e guardrails ao ledger antes de habilitar retries. Uma integração externa precisa reconciliação por ID da tentativa e prova de que retries internos e tempo após desconexão ficam dentro do orçamento contratado. O prazo e a concorrência de TEST servem para verificar o mecanismo. O lock global simplifica a prova de atomicidade e precisa de medição sob carga antes de qualquer promoção. Produção exige limites calibrados, monitoramento de deriva, retenção aprovada, isolamento distribuído do corpus e defesa de borda para pressão de tráfego inválido ou de várias redes.

Proposta para a primeira inferência conversacional real, sujeita à aprovação do provedor, corpus e teto financeiro. Usar TEST descartável com poucos roteiros sintéticos em pt-BR, consulta direta do Qwen3 Embedding, dez chunks e três projetos, uma execução por vez e retries externos desabilitados. Autorizar apenas as duas consultas MCP públicas já avaliadas, manter guardrails e conferir cada recibo no ledger. Incluir um caso de orçamento esgotado antes da chamada e um cancelamento durante execução, com confirmação do débito. Aprovar antes os limites de tokens por etapa, o prazo real e o critério de parada. Sem publicação de rota em DEV ou PROD.

## Repetição do ensaio

Use a [montagem de sessões](i10-anonymous-sessions-test.md#repetição), com pasta ignorada `infra/identity/.local/i10-quotas`, container `i10-quota-pg` etiquetado `io.portfolio.trial=i10-quotas` e sem volumes. Aplique, no banco descartável `i10_session_test`, `anonymous-session-test.sql` seguido de `anonymous-quota-test.sql` do AI. Configure `ANON_SESSION_TEST_LAB=quotas` junto do opt-in e das credenciais efêmeras descritas nas sessões. O laboratório reutiliza as portas 19621–19625. O classpath Java pode ser obtido do relatório Surefire de `mvn -o -C test`, sem plugin adicional.

Execute a sonda de sessões no modo `test` com taxas folgadas no banco descartável para a regressão histórica. Depois use `tests/integration/portfolio-ai-quotas.mts quotas` com as mesmas opções Node do laboratório de sessões. A sonda consulta e altera somente o container verificado. Para a falha de processo, execute o modo `crash` e reinicie a JVM de TEST da porta 19624 em outro terminal assim que surgir `restart.json` na pasta ignorada. O modo `resume` comprova a reconciliação pós-reinício. O arquivo transitório inclui uma sessão sintética e deve ser descartado com o laboratório.
