# I-10 · Serviço público do Portfolio AI em TEST

Revisões de entrada em Platform `dev@a2b0b6e`, Portfolio AI `pos-ia@820294f`, Knowledge `pos-ia@51fc680` e MCP `pos-ia@85c4593`. A cobertura do catálogo é de projetos publicados pelo snapshot atual. As demais áreas do Knowledge Studio continuam fora do corpus público do chat.

## Implementação

- O Portfolio AI conserva o agente interno e o contrato `POST /portfolio`. O perfil de build `public-chat-test` registra `POST /api/v1/public-chat`, com opt-in de runtime e HTTPS no loopback. Um filtro Vert.x vincula método, caminho e impressão SHA-256 do certificado mTLS do BFF. O perfil mantém o índice interno desabilitado e nega a superfície interna nesta instância descartável.
- O Java compartilha autoridade de sessão, memória, quotas e recibos entre réplicas. Há expiração após 30 minutos de inatividade ou duas horas, até três conversas, 24 turnos admitidos por sessão e uma execução por conversa. As janelas de taxa e orçamento globais e por visitante são verificadas no PostgreSQL. A reserva local para o serviço é de 8.832 tokens, com slots independentes para guardrails, planejamento, embedding, decisão e síntese. Resultados incertos conservam a reserva até reconciliação ou débito conservador.
- O planejador gera uma consulta semântica independente. A recuperação exige a geração vigente do PGVector. O cliente MCP aceita apenas as duas Tools públicas e valida a projeção recebida contra o snapshot. As classes existentes `PromptInjectionGuard` e `RecruiterOutputGuard` executam com classificadores do modelo isolado e têm seus recibos contabilizados. O modelo do agente interno fica fora desse caminho.
- Cada réplica consulta o snapshot por mTLS, confirma o ETag e registra época, revisão monotônica e hash no PostgreSQL compartilhado. A observação de uma versão nova invalida a memória derivada de versões antigas. A manutenção também observa o snapshot e limpa leases vencidos. Uma réplica escritora explicitamente habilitada regenera somente a projeção pública. Epoch diferente ou revisão regressiva bloqueia o fluxo, exigindo reconciliação operacional antes de mudar a origem do catálogo.
- O BFF aceita o cookie opaco host-only e verifica Origin, Fetch Metadata, forma e tamanho. Deriva a chave idempotente vinculada ao visitante e à conversa e usa apenas a operação HTTPS dedicada. O Java recebe o digest do cookie por mTLS. O envio entrega 204 ao BFF depois de preparar o resultado. O passo seguinte revalida a revisão, consome o recibo e entrega texto. Um cancelamento tenta descartar apenas o turno correspondente. O encerramento da espera HTTP não confirma que todos os participantes pararam.

## Laboratório

Usar PostgreSQL 17.12/PGVector 1.0.0 descartável, JDBC `verify-full`, V1 e V3–V8 e V13 no catálogo sintético, as [fixtures anteriores](i10-local-conversation-continuation-test.md) e o SQL de sessão do Portfolio AI em `src/main/resources/db/public-chat/public-chat.sql`. Criar as roles efêmeras antes de aplicar o SQL. Usar bases, certificados e portas exclusivos de TEST. A porta do Knowledge é 19724, MCP 19725, as réplicas AI 19726 e 19729 e o processo que responde ao protocolo de modelo 19727. Para a comparação de latência, registrar o instante da confirmação no Java e o recebimento dos headers HTTP pelo cliente de TEST no mesmo host.

Compilar o Portfolio AI com `-Dquarkus.profile=public-chat-test`. Fornecer `PUBLIC_CHAT_TEST_TLS`, `PUBLIC_CHAT_TLS_DIRECTORY`, `PUBLIC_CHAT_TLS_PASSWORD`, o JDBC e senhas dedicados de sessão e leitura vetorial. Configurar `PUBLIC_CHAT_BFF_FINGERPRINT` com a impressão SHA-256 em hexadecimal minúsculo do certificado BFF em DER. Configurar `PUBLIC_CHAT_ENABLED=true` somente nas cópias TEST. Uma réplica pode receber a credencial escritora e `PUBLIC_CHAT_INDEX_ENABLED=true`. As chamadas a modelos no ensaio HTTP são substituídas pelas respostas determinísticas da [fixture local](../../../tests/fixtures/portfolio-ai-public-model.mjs). Os guardrails Java permanecem no fluxo real. A avaliação conversacional anterior com Ollama real é evidência separada.

O Next executa com `BFF_ENV=test`, `BFF_PUBLIC_CHAT_TEST_ENABLED=true`, `BFF_PUBLIC_CHAT_TEST_ORIGIN` igual à origem HTTPS temporária, `BFF_PUBLIC_CHAT_TEST_TLS_DIRECTORY` com a CA, a chave e o certificado efêmeros e `PORTFOLIO_AI_BASE_URL` na réplica TEST. A [matriz HTTP](../../../tests/integration/portfolio-ai-public-http.mjs) usa a origem 19721 e valida o identificador do PostgreSQL descartável antes da mutação sintética.

## Resultado observado

| Cenário | Evidência HTTP e de armazenamento |
|---|---|
| Fronteiras | Origem incorreta no Next e certificado de observador no Java receberam 403. Sem certificado, a conexão TLS falhou. A rota interna recebeu 403 na instância de TEST. Um segundo visitante não pôde usar o handle do primeiro. |
| RAG + MCP | HTTP 200 pelo Next. A fixture verificou a consulta semântica sem ID, a recuperação de Azimute no PGVector real e o detalhe de Ponte pelo MCP real. A resposta chegou sem cache. |
| Réplicas e orçamento | Uma JVM preparou o turno e a segunda confirmou a entrega. Replay de envio e de recibo recebeu 409. A tentativa concorrente recebeu 429. O ledger conciliou cinco reservas, com 435 tokens reportados pelo simulador, custo zero e sem débito duplicado. |
| Guardrails do produto | A validação de entrada retornou 400 após `BLOCK` do classificador de TEST. A validação de saída detectou o canário de chave privada localmente e retornou 502 sem propagar o rascunho. |
| Retirada | O turno em voo recebeu 409 no Next sem texto. A segunda réplica recusou o contexto anterior com 404. As três bases descartáveis convergiram à revisão 2. O catálogo e o índice ativo passaram a cinco documentos e o índice ficou com nove chunks. Zero históricos da revisão anterior permaneciam acessíveis no banco de sessões. |
| Revogação | HTTP 204 no BFF após apagar a sessão do segundo visitante. |
| Cancelamento direcionado | Uma réplica cancelou com 204 um turno que a outra já havia preparado. A tentativa de entrega tardia recebeu 404 sem corpo. O cenário foi executado à parte da matriz de retirada. |

A rodada inicial aceitou um certificado de observador com a regra de roles declarativa. O pacote do AI não trazia a extensão que aplica essa regra. A matriz parou antes da inferência. A rodada válida usa a verificação explícita do certificado no Vert.x e executou a negativa antes de criar sessões.

Na amostra em loopback, o intervalo entre a confirmação final no Java e o recebimento dos headers HTTP foi **5 ms**. A amostra entre o término do comando de retirada no PostgreSQL e a recusa HTTP do turno em voo foi **643 ms**. A primeira medida começa no log emitido logo após o último HEAD autorizado. A segunda é uma medida de propagação observada após a confirmação do comando no cliente, com a fixture liberando o modelo pendente. Os valores descrevem duas janelas distintas.

O Maven offline aprovou 45 testes de regressão e o teste direcionado de normalização das tecnologias do MCP. Os 146 testes BFF, TypeScript, ESLint em `src` e `tests`, build Next e inspeção dos artefatos públicos passaram. A execução de ESLint na raiz incluiu artefatos gerados de laboratórios antigos sob `infra/dev/.local`. O lint foi delimitado à árvore de código e testes para evitar diagnosticar os builds arquivados. O traço final do Route Handler teve 111 arquivos e zero caminhos TLS ou segredos do laboratório.

O laboratório foi removido após o ensaio. O inventário preservou oito volumes e os três listeners de DEV originais, com os dois PostgreSQL persistentes saudáveis. Knowledge e MCP mantiveram os checkouts limpos.

## Retenção e consistência residual

A recusa lógica de entrega e o descarte do contexto limitam o uso pela aplicação. A confirmação HTTPS do Knowledge, o armazenamento compartilhado do AI e a entrega HTTP acontecem em transações e conexões distintas. Uma retirada que ocorra após a última confirmação pode concorrer com bytes já em trânsito. A observação em loopback não estabelece SLA nem limite máximo em produção. Cópias já entregues ao cliente continuam fora do alcance da revogação.

Versionamento de linhas e limpeza física têm tempos distintos. Uma versão antiga pode permanecer em páginas de heap, TOAST e índices até o PostgreSQL poder reaproveitá-las. O `VACUUM` normal libera espaço para reúso e não comprova sobregravação de todos os bytes. Um `DELETE` também não remove cópias anteriores registradas em WAL, réplicas ou backups. A recuperação por PITR pode reconstruir um estado anterior à retirada. [Rotina de VACUUM do PostgreSQL 17](https://www.postgresql.org/docs/17/routine-vacuuming.html) · [WAL e recuperação em um ponto no tempo](https://www.postgresql.org/docs/17/continuous-archiving.html)

Antes de aprovar uso persistente, definir retenção e acesso por classe para WAL, réplicas e backups, descarte dos conjuntos expirados e política de restauração que bloqueie chat até reconciliar a revisão com o Knowledge. A leitura de backups históricos e testes de descarte físico ficam fora deste laboratório descartável.

Para retorno em TEST, desabilitar o opt-in do BFF e parar as réplicas montadas com `public-chat-test`. A reinstalação do pacote padrão deixa a superfície interna com suas configurações anteriores. A geração pública e o banco de sessões podem ser removidos junto do laboratório.
