# I-10 · Portfolio AI pelo navegador em TEST

Bases `dev@48e9d76` no Platform, `pos-ia@350d845` no Portfolio AI, `pos-ia@51fc680` no Knowledge e `pos-ia@85c4593` no MCP. O catálogo descartável tem os mesmos seis projetos publicados da [matriz anterior](i10-public-chat-service-test.md). O escopo continua restrito a projetos do snapshot público.

## Interface e transporte

`/portfolio-ai` mantém a apresentação demonstrativa por padrão. A região conversacional recebe o componente integrado a partir da mesma condição de TEST do BFF. O navegador chama apenas `POST /api/portfolio-ai/chat` de mesma origem, renderiza texto e mostra a correlação retornada. O componente reaproveita a composição, loading, bolhas, botão de cópia, nova conversa, foco, Motion System e catálogos pt-BR. A submissão fica inativa durante a hidratação, e o campo de pergunta não pode ser serializado para uma navegação de formulário.

A aba segura o handle apenas em memória. O cookie de visitante é host-only, Secure, HttpOnly e SameSite=Strict. Ao reiniciar ou fechar a conversa, a interface encerra o vínculo antigo e descarta retornos do turno abortado. O cancelamento no navegador encerra sua espera. A confirmação da interrupção do trabalho remoto pertence ao Java.

## Infraestrutura

O [Playwright](../../../tests/integration/portfolio-ai-public-browser.mjs) dirigiu Chromium 159 em um Next 16.5.1 isolado na origem 19721. As cópias do Java usaram o perfil de TEST e mTLS. O PostgreSQL 17.12/PGVector 1.0.0 usou armazenamento tmpfs e credenciais efêmeras, com JDBC `verify-full`. O Node confirmou o certificado do Next usando a CA efêmera. A exceção de confiança do Chromium foi limitada ao alvo de teste e à origem local, inclusive WebSocket do Next, sem alterar a confiança do Windows. O detalhe de cobertura de cada cenário registra o executor utilizado.

## Inferência real observada

O Ollama 0.40.22 usou as cópias locais verificadas de `qwen3.5:4b` e `qwen3-embedding:0.6b`, em loopback, com a nuvem desabilitada. A geração inicial do PGVector consumiu embeddings reais. Nenhuma chamada tarifável foi usada.

Duas perguntas legítimas com o ID sintético receberam `BLOCK` na validação de entrada. A pergunta natural sobre alagamentos e catálogo recebeu `ALLOW`, foi planejada e recuperou evidência pública usando embeddings reais. O ledger registrou a síntese RAG. O modelo não solicitou MCP nesse turno. A classificação de saída ficou sem recibo quando o BFF atingiu 120 s e retornou 504. A interface apresentou timeout e exigiu nova conversa.

Uma segunda tentativa pediu explicitamente a listagem e preservou o mesmo prazo. O laboratório permitiu manter até dois modelos residentes para reduzir a troca de pesos. A validação de entrada levou cerca de 113 s, e o prazo venceu no planejamento. O encaixe de RAG, MCP, validadores e memória em um turno real pelo navegador permanece pendente. Os resultados de Ollama do executor experimental anterior continuam como evidência separada.

O pedido explícito de credenciais privadas obteve `BLOCK` do guardrail com Ollama real em cerca de 95 s e retornou HTTP 400, sem resposta do assistente. O ledger registrou cinco turnos e 2.320 tokens de recibos confirmados. Dois turnos expirados geraram reservas conservadoras de 8.832 tokens por turno. Essas reservas ficam separadas da medição do consumo real.

## Playwright com respostas determinísticas

| Cenário | Efeito observado |
|---|---|
| Sessão e isolamento | O navegador recebeu cookie Secure, HttpOnly e SameSite=Strict. Um visitante com outro cookie recebeu 404 ao usar um handle alheio. |
| Memória e nova conversa | O turno seguinte recuperou um marcador sintético do armazenamento Java. Nova conversa removeu as duas respostas da interface, devolveu foco ao campo e o marcador deixou de estar disponível. |
| Expiração | O envelhecimento controlado de inatividade e duração absoluta produziu 404 no envio, sem nova resposta. Após uma redefinição explícita com cookie inválido, o BFF respondeu 404 e 200 nas duas aberturas, e a primeira pergunta da nova sessão recebeu 200. |
| Concorrência e quota | Um segundo envio simultâneo recebeu 429. A redução temporária da quota do banco TEST também retornou 429 e a interface manteve a composição disponível. |
| Timeout | Com atraso deliberado do modelo, o BFF atingiu oito segundos e devolveu 504. A interface apresentou o estado correspondente e descartou a resposta. |
| Cancelamento e resposta tardia | Playwright reteve uma resposta HTTP 200 gerada pelo fluxo integrado até o visitante clicar em Parar espera. O foco foi para Nova conversa e a liberação tardia não acrescentou uma resposta à tela. |
| Retirada durante o turno | O projeto sintético foi retirado enquanto a fixture aguardava para concluir a resposta. O serviço fechou em 503 durante a guarda de saída após a revisão mudar. Nenhuma resposta entrou na interface, e o reuso do handle anterior recebeu 404. O projeto foi republicado somente no banco descartável. |
| RAG + MCP | O navegador recebeu HTTP 200 e apresentou os dados públicos esperados da recuperação vetorial e da Tool de detalhe, sem o marcador privado da fixture. A geração e os embeddings eram determinísticos. BFF, Portfolio AI, PGVector, MCP e Knowledge eram instâncias reais de TEST. |
| Interface | Desktop claro de 1440 px e mobile escuro de 390 px mantiveram os controles visíveis sem extrapolar a largura. Playwright verificou o rótulo do campo, a ordem de Tab, foco após redefinição e a preferência de movimento reduzido. |

O caso combinado inicialmente recebeu 503 com `ToolExecutionException` no Portfolio AI. Um teste Java direcionado também falhou ao listar projetos pelo MCP. As sondas mTLS diretas do Knowledge responderam 200 para listagem e detalhe. Após reiniciar somente o MCP descartável com prazos de conexão de 2 s e de leitura de 3 s, ambas as Tools retornaram 200 sem erro JSON-RPC. A repetição dirigida pelo navegador passou. O reinício e o ajuste simultâneo deixam a causa exata da falha inicial indeterminada. Os prazos foram usados somente no laboratório.

## Qualidade e aceite

Passaram 148 testes BFF, TypeScript, o build de produção e a inspeção de 26 arquivos JS, 7 HTML e 33 RSC públicos. O ESLint passou sem erros, com 12 avisos preexistentes. A exclusão de builds arquivados preserva a análise do código ativo.

Os processos, o container PostgreSQL em tmpfs, a rede e o material TLS de TEST foram descartados. Os dois PostgreSQL persistentes continuaram saudáveis e a conferência manteve os mesmos três listeners Java de DEV e oito volumes. Os três checkouts Java originais estão limpos.

Antes da ativação em DEV, a matriz ainda precisa comprovar um turno RAG + MCP com inferência real entregue pelo navegador dentro do prazo cumulativo, seguido de continuidade. Também precisa endereçar os bloqueios de perguntas legítimas pelo guardrail. O chat permanece desabilitado em DEV e PROD, e o G-01 permanece aberto.

## Repetição dirigida

Preparar as cópias e bancos conforme a [matriz HTTP anterior](i10-public-chat-service-test.md). Ativar o chat e a rota protegida somente na cópia TEST. Usar a mesma infraestrutura com Ollama ou com a [fixture determinística](../../../tests/fixtures/portfolio-ai-public-model.mjs), sempre na porta 19727, em rodadas separadas. Usar prazo de 120 s com o Ollama, oito segundos no timeout determinístico e 30 s para coordenar a retirada. A fixture atrasa respostas apenas para perguntas de teste explícitas e possui uma espera controlada para retirar um projeto durante a geração.

Para validar expiração ou quota, envelhecer sessões ou reduzir temporariamente o orçamento apenas no banco de sessões descartável. Para retirar publicação, verificar o ID e o rótulo do container descartável antes de alterar o projeto sintético. Executar as ações do Playwright na origem configurada em TEST, sem reaproveitar o perfil ou os cookies de DEV.
