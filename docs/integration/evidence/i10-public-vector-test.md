# I-10 · Indexação vetorial pública em TEST

Bases da homologação `dev@05012ed` no Platform, `pos-ia@4f23aeb` no Portfolio AI, `pos-ia@51fc680` no Knowledge e `pos-ia@85c4593` no MCP. O ensaio usou código Java do AI com PGVector real e snapshot HTTPS do Knowledge 4.0.1 em mTLS. PostgreSQL 17.12 e PGVector 1.0.0 executaram em armazenamento tmpfs com imagem local `pgvector/pgvector@sha256:5b07d56d9dff59b4dcfa6bb385f1870c9c4a2f30389bab4444e8d361e0739061`. JDBC usou TLS `verify-full` e SCRAM. A rede do container foi criada para o ensaio e a porta do banco foi publicada em loopback. O protocolo de rede não é uma homologação do laboratório I-03.

## Matriz Java

| Controle | Evidência |
|---|---|
| Publicação e busca | O índice inicial veio somente do snapshot homologado. O vizinho mais próximo correspondeu ao projeto e campo esperados no PGVector. A publicação posterior entrou na nova geração |
| Proveniência e integridade | IDs estáveis na leitura repetida, manifesto conferido e texto restrito a nome, resumo e tecnologias aprovados. O leitor recusou a geração após a exclusão de chunks da fixture e o escritor recusou reaproveitamento do manifesto incompleto |
| Isolamento | Certificado interno recusado pelo snapshot público. Leitor e escritor públicos sem acesso ao banco da sonda interna. Identidade interna sem acesso ao banco público. Leitor sem escrita e escritor sem DDL. Canários privados ausentes do índice |
| Atualização e concorrência | Dois escritores disputaram a mesma geração. O leitor observou o manifesto anterior até o commit. Um escritor ativou, o outro verificou a geração sem recalcular vetores. Alterar a revisão de embeddings também invalidou uma resposta em composição |
| Falha parcial | Com um lote já inserido na transação, falha no lote seguinte reverteu exclusões e inserções. O estado anterior permaneceu íntegro, mas inacessível à recuperação quando o Knowledge informou versão posterior. Novo ensaio de indexação ativou a revisão válida |
| Retirada e republicação | HEAD rejeitou 412 para a revisão anterior quando a retirada ocorreu antes da busca ou durante a composição. Após a indexação, o projeto retirado deixou de aparecer. Republicar os mesmos documentos criou outra geração. O snapshot antigo continuou inválido |
| Contexto | Conversas independentes. A troca de geração removeu a resposta anterior do contexto. Uma falha da validação no final do turno descartou a resposta em voo e limpou a memória do ensaio |
| Indisponibilidade e vazio | Destino indisponível bloqueou indexação e leitura. Uma falha no cliente de transporte durante a composição também bloqueou a entrega. Catálogo vazio ativou geração válida com zero chunks, sem solicitar embeddings de indexação |

Os dois testes `PublicVectorDatabaseTest` executaram sem falhas, erros ou skips. A função de embeddings foi sintética e determinística. A etapa de composição usou callbacks de teste, inclusive para disparar a retirada antes da validação final. A regressão offline, pelo ciclo `mvn -o -C test`, passou em 45 testes e deixou 9 cenários opt-in sem executar nessa rodada. Esse ciclo usa a configuração do projeto que separa os testes de reprompting do classpath CDI.

## Repetição

1. Prepare uma nova cópia descartável do Knowledge no perfil `public-snapshot-test` conforme as [evidências do snapshot](i10-public-snapshot-test.md). Use as fixtures v1/v2 do Studio e a V13 somente no catálogo descartável `studio_catalog`. O ensaio espera o serviço HTTPS na porta 19575, mTLS com os certificados de teste `snapshot-public-test` e `snapshot-internal-test`, além de `trust.p12` com a CA efêmera.
2. Crie o PostgreSQL descartável em `127.0.0.1:19574`, com TLS, os bancos `i10_public_vector_test` e `i10_internal_canary` e três contas efêmeras. Aplique `src/test/resources/public-rag/public-vector-test.sql` do AI ao banco público, como provisionador. No banco de controle interno, revogue CONNECT de PUBLIC, conceda à conta `internal_vector_canary` e inclua a tabela `internal_only` com um único conteúdo sintético `INTERNAL_VECTOR_CANARY`. Use `public_vector_writer` e `public_vector_reader` como as contas declaradas pelo SQL.
3. Conceda a `catalog_mutator` acesso somente ao catálogo de TEST. A matriz precisa ler IDs e atualizar `portfolio_published` em projetos, ler `project_id` e atualizar `summary` e `technologies` na projeção aprovada. Mantenha as credenciais das contas e dos certificados fora do Git.
4. Execute `mvn -o -C test-compile` e depois `mvn -o -C -Dtest=PublicVectorDatabaseTest surefire:test` na cópia AI. A matriz usa `PUBLIC_VECTOR_TEST_URL` com `sslmode=verify-full` e CA própria, `PUBLIC_VECTOR_TEST_WRITER`, `PUBLIC_VECTOR_TEST_READER`, `PUBLIC_VECTOR_TEST_INTERNAL`, `PUBLIC_VECTOR_TEST_MUTATOR`, `PUBLIC_VECTOR_TEST_STORE_PASSWORD`, `SNAPSHOT_TEST_TLS` e `SNAPSHOT_TEST_PORT`. A porta local 19576 deve estar livre para a negativa de origem indisponível. Recrie as fixtures entre execuções, pois o cenário retira a publicação de todos os projetos ao final.

## Limites de homologação

O ensaio valida os controles da recuperação. A qualidade semântica, a capacidade com volume real, a retenção de dados retirados e a memória distribuída exigem homologação própria. Há uma janela entre a confirmação final do Knowledge e a entrega ao consumidor, pois os serviços não compartilham uma transação. O leitor só passa dados à aplicação por meio da validação de vigência. A remoção física dos chunks obsoletos ocorre na próxima indexação bem-sucedida, e cópias já entregues ficam fora do alcance da revogação. [Plano e proposta de embeddings reais](../portfolio-ai-public-rag-plan.md).

O processo Java, o container e a rede descartáveis foram removidos. Os volumes conferem com o inventário anterior e as duas instâncias PostgreSQL persistentes continuaram saudáveis. O manifesto de 392 documentos e 545 chunks permanece como referência da última homologação interna. Não houve consulta, ingestão ou reindexação desse corpus, chamadas a provedores ou alteração dos bancos persistentes. Chat e G-01 seguem no checkpoint anterior.
