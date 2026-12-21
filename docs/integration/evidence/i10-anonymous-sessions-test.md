# I-10 · Sessões anônimas e memória em TEST

Bases `dev@a17f70e` no Platform e `pos-ia@7a12417` no Portfolio AI. O ensaio executa dois BFFs Node independentes e duas JVMs independentes, com um PostgreSQL 17.12 descartável em tmpfs. HTTPS usa a CA do ensaio e o Java aceita apenas a identidade mTLS do BFF. O JDBC valida o servidor com `verify-full` e autentica o papel restrito por SCRAM. As entradas, o ranking, o avanço de revisão e as respostas são determinísticos. O snapshot e o modelo são simulados neste ensaio. A baseline experimental é consulta direta com Qwen3 Embedding de 1.024 dimensões, 10 chunks candidatos e até três projetos. A recuperação semântica real continua coberta no ensaio anterior. [Benchmark semântico](i10-public-semantic-test.md).

## Política exercitada

| Controle | Política de TEST |
|---|---|
| Sessão | Cookie `__Host-portfolio-ai-test` opaco de 256 bits com `Secure`, `HttpOnly`, `SameSite=Strict`, `Path=/` e sem `Domain`. A autoridade Java recebe o digest do segredo sobre mTLS e guarda apenas esse digest. O BFF exige POST e Origin exata. Cookie duplicado e identidade forjada são recusados |
| Titularidade | O BFF fornece o solicitante autenticado no servidor a partir do cookie. O Java confere dono, sessão, conversa e validade no PostgreSQL em cada operação. Handles são independentes por conversa. O identificador usado no `Session-Id` do transporte é um ticket de turno criado pelo BFF e fica na rede privada |
| TTL e janela | Duração máxima de 2 horas e 30 minutos sem turno admitido, usando relógio do banco. A janela LangChain4j mantém até 20 mensagens. O protótipo admite até oito conversas por sessão e doze turnos por conversa |
| Revogação e nova conversa | O Java exclui a sessão e as conversas em cascata, ou substitui apenas a conversa alvo em uma transação. O expurgo remove sessões expiradas, revisões obsoletas e turnos com ticket vencido. A fixture executa a tentativa de varredura a cada segundo |
| Concorrência | Um ticket por conversa. O Java grava a memória em estado pendente com o mesmo ticket. A checagem final do BFF valida sessão, posse, ticket, recibo, prazo e revisão no Java e encerra o ticket. Sem confirmação, a conversa pendente é removida ao vencer o prazo |
| Prazo e cancelamento | 1.800 ms para a operação BFF inteira desde o início, cobrindo leitura do corpo, envio ao Java e confirmação. O BFF transmite o saldo ao Java, que limita reserva e confirmação. Cancelamento ou erro incerto tenta fechar a conversa com orçamento de 600 ms separado da resposta. O expurgo cobre a perda do BFF. Nenhuma repetição automática |

O serviço de TEST usa o mesmo tipo de janela de memória do agente, com codecs Jackson apenas para o par `user` e `assistant`. O codec do Quarkus exige CDI, então o laboratório usa as classes LangChain4j diretamente em uma JVM isolada. A memória é reconstruída por turno e a cópia local é liberada ao final. O teste de sessões aproveita a preparação e a validação do transporte `assistant.message` do BFF. O agente interno, seu store e suas propriedades de execução continuam no caminho existente. [Janela LangChain4j](https://docs.langchain4j.dev/tutorials/chat-memory/) · [Cookies com prefixo de host](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie#cookie_prefixes).

## Resultados

| Grupo | Evidência observada |
|---|---|
| Identidade e fronteira | Cookie host-only protegido, POST com origem exata, rejeição de cookie duplicado e forjado. Outro visitante não acessou a conversa, mesmo enviando cabeçalhos que alegavam o dono. O Java recusou conexão sem certificado e respondeu 403 a outro certificado válido da CA |
| Continuidade e isolamento | A segunda réplica recuperou o contexto gravado pela primeira. Outra aba do visitante e outro visitante receberam contexto vazio. A troca de conversa apagou a anterior e preservou a outra aba |
| Concorrência e revogação | A segunda mensagem na mesma conversa recebeu 429. Revogação em outra réplica apagou todas as conversas da sessão, impediu a entrega em voo e preservou a sessão do outro visitante |
| Prazo e cancelamento | O BFF devolveu 504 com desfecho incerto e encerrou a espera. Após desconexão não houve regravação. Sem BFF para confirmar, o Java removeu tanto a reserva vencida quanto a memória já gravada em estado pendente |
| Snapshot | A mudança da revisão sintética durante um turno bloqueou a entrega. A conversa obsoleta ficou indisponível nas duas réplicas e foi removida, e uma nova conversa recebeu só a revisão atual. Sem revisão consultável, o BFF devolveu 503 |
| TTL | Datas controladas no banco comprovaram recusa e exclusão da memória após 30 minutos sem atividade e após 2 horas absolutas, inclusive com atividade recente no cenário absoluto |

Os seis grupos passaram por HTTPS em processos separados. A regressão offline passou em 144 testes BFF e 45 Java, com 10 testes Java opt-in fora dessa rodada. TypeScript, ESLint direcionado e o teste de fronteira do Next passaram. O cliente Next continuou recusando a importação de módulos exclusivos de servidor. O ensaio não repetiu o benchmark semântico.

Os quatro processos, certificados efêmeros, banco em tmpfs, rede e cópia de trabalho foram descartados. O inventário de volumes permaneceu igual e os dois bancos persistentes ficaram saudáveis. O corpus interno de referência de 392 documentos e 545 chunks ficou fora do ensaio. Nenhuma rota de sessão anônima foi montada em DEV ou PROD, e o G-01 continua aberto.

## Consistência, retenção e limites

A exclusão confirmada corta o acesso pela API em todas as réplicas e impede que um ticket atrasado regrave a linha. O protótipo comprova a remoção lógica da memória no PostgreSQL. Páginas MVCC, WAL, backups, logs ou cópias entregues ao navegador têm ciclos distintos. Antes de operar com dados reais, definir as janelas desses artefatos, segregação de backups e rotina de expurgo. O serviço não registra textos nem cookies. As cópias privadas do ensaio são descartadas integralmente.

A revisão sintética é coordenada no próprio PostgreSQL do ensaio. Com Knowledge e AI separados, o último HEAD ou o evento de revogação e a entrega ao navegador têm uma janela residual. Também existe uma janela entre a confirmação de um turno e sua chegada ao cliente. O ensaio não promete interrupção imediata do trabalho já iniciado nem confirma o recebimento pelo navegador. Na futura integração, verificar a revisão na origem antes de usar o contexto e antes da entrega, bloquear se a origem estiver indisponível e homologar a revogação contra Knowledge real em múltiplas instâncias. O histórico visual continua local na UI e precisará descartar a espera ou reiniciar a conversa ao receber desfecho incerto.

## Quotas e custo para revisão

- Começar com no máximo um turno em execução por conversa, três conversas ativas e 24 turnos por sessão de 2 horas. Manter limite separado de criação de sessões, por visitante e por origem de rede, com margem para NAT compartilhado. Rate limit e capacidade global devem ser aplicados em armazenamento compartilhado.
- Reservar orçamento global e por sessão antes de chamar recuperação, modelo ou guardrails. Contabilizar tokens de entrada e saída, chamadas MCP autorizadas, reprompts e trabalho após desconexão. Teto de requisições não substitui teto de tokens ou de custo. Cancelamento só libera a reserva de trabalho quando o executor confirma término.
- Fechar admissão se o store de quotas, a origem ou guardrails falharem. Homologar fila, prazo e orçamento cumulativos com o termo de custo do provedor aprovado, antes de autorizar inferência ou tráfego real.

## Repetição

Use a [separação TLS do laboratório vetorial](i10-public-vector-test.md#repetição) como referência, com banco novo `i10_session_test` em `127.0.0.1:19623`, papel `session_test_app` e o SQL `src/test/resources/public-session/anonymous-session-test.sql` do AI. O organizador cria a CA e os pares `server`, `postgres`, `session-test-bff` e `session-test-observer`. Emita SAN `IP:127.0.0.1` para servidores e EKU de cliente para os dois últimos. Gere `server.p12` e `trust.p12` sob a CA descartável. Os segredos Java são `ANON_SESSION_TEST_DB_PASSWORD` e `ANON_SESSION_TEST_STORE_PASSWORD`. Use `ANON_SESSION_TEST_DB` com TLS `verify-full`, `ANON_SESSION_TEST_TLS` e o opt-in `ANON_SESSION_TEST_RUN=true`.

Compile o AI offline e execute `dev.ia.publicsession.AnonymousSessionTestServer` com o classpath de testes nas portas 19624 e 19625. No Platform, inicie dois processos da [sonda HTTP](../../../tests/integration/portfolio-ai-anonymous.mts) com argumentos `serve 19621` e `serve 19622`, depois um terceiro com `test`. Use `node --conditions=react-server --import ./tests/bff/register-server-only.mjs` em cada processo. A pasta ignorada esperada é `infra/identity/.local/i10-sessions`, com `tls` e `container.id` para o container `i10-session-pg` etiquetado `io.portfolio.trial=i10-sessions` sem volumes. Recomece com revisão 1 e sessões vazias entre ensaios. A sonda controla datas e revisão somente nesse banco, depois de verificar os identificadores.
