# I-10 · Recuperação semântica pública com embeddings reais

Ensaio local em TEST com Platform `dev@a46766c`, Portfolio AI `pos-ia@18cae5a` e Knowledge `pos-ia@51fc680`. O Java consultou o Knowledge 4.0.1 em mTLS e recuperou os vizinhos no PostgreSQL 17.12/PGVector 1.0.0 descartável, com TLS `verify-full`, SCRAM e contas exclusivas. O processo temporário do Ollama escutou em loopback, com nuvem desabilitada e apenas os blobs verificados do modelo local. O ensaio executou embeddings, sem inferência conversacional ou avaliação por LLM.

## Configuração e método

| Parâmetro | Valor medido ou aplicado |
|---|---|
| Ollama e modelo | 0.40.22, `qwen3-embedding:0.6b`, Q8_0, 595,78 M parâmetros |
| Manifesto SHA-256 | `d84267e5df12e19a8be357ab23b88966d61137226724f399707dee270cebccd3` |
| Embeddings | 1.024 dimensões nativas, norma L2 verificada em Java, `num_ctx=512`, `truncate=false`, lote de indexação de até 16, uma requisição de embedding por consulta |
| Execução Ollama | `OLLAMA_NUM_PARALLEL=1`, `OLLAMA_MAX_LOADED_MODELS=1`, `keep_alive=5m` |
| Segmentação | Splitter recursivo por campo público (nome, resumo e tecnologias aprovadas), com alvo de 1.000 caracteres e sobreposição de 150 |
| Recuperação | Distância L2 exata do PGVector, filtrada pela geração pública, até 10 chunks candidatos. Deduplicação por ID de projeto, mantendo o primeiro chunk encontrado. Avaliação em K=1, 3 e 5 |
| Equipamento | Windows, NVIDIA GTX 1650 de 4 GiB, 31,82 GiB de RAM física. O log CUDA confirmou 29/29 camadas na GPU |

O conjunto `semantic-catalog-pt-br.json` no Portfolio AI tem 24 projetos publicados sintéticos, 72 chunks e 24 perguntas em português. Cinco perguntas tiveram dois projetos relevantes e as demais, um. O banco também incluiu um projeto retido e canários privados. Os julgamentos foram definidos antes das medições. A fixture UTF-8 com LF tem SHA-256 `8522019225178b6f34030fa91e3ef232866adbc50eb8e33dd4d5a61092c3d608`. Os mesmos documentos e os mesmos vetores indexados serviram às duas variantes. A segunda prefixou apenas a consulta com `Instruct: Retrieve portfolio projects that answer this Portuguese question.` e uma nova linha seguida de `Query: `, conforme formato do modelo. [API de embeddings do Ollama](https://docs.ollama.com/api/embed) · [Cartão do Qwen3-Embedding](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B).

As métricas são médias por pergunta. Recall divide os acertos pelos projetos relevantes à pergunta. Precision divide por K. MRR@K usa o recíproco da posição do primeiro relevante dentro de K, ou zero. Hit Rate@K conta perguntas com pelo menos um acerto. Os percentis usam a posição `ceil(n × percentil)` na série ordenada. Foram 24 consultas medidas por variante, com ordem alternada e uma consulta de aquecimento descartada para cada variante. A latência cobre o turno Java completo, incluindo GET do snapshot, embedding local, busca PostgreSQL e revalidações. [Dados por pergunta e medições](i10-public-semantic-results.json).

## Resultados

| Variante | K | Recall | Precision | MRR@K | Hit Rate |
|---|---:|---:|---:|---:|---:|
| Direta | 1 | 85,42% | 95,83% | 0,9583 | 95,83% |
| Direta | 3 | 95,83% | 38,89% | 0,9583 | 95,83% |
| Direta | 5 | 95,83% | 23,33% | 0,9583 | 95,83% |
| Com instrução | 1 | 81,25% | 91,67% | 0,9167 | 91,67% |
| Com instrução | 3 | 95,83% | 38,89% | 0,9375 | 95,83% |
| Com instrução | 5 | 95,83% | 23,33% | 0,9375 | 95,83% |

| Medição | Resultado |
|---|---:|
| Direta P50 / P95 | 657 / 854 ms |
| Com instrução P50 / P95 | 655 / 956 ms |
| Primeiro embedding, com carregamento | 5,68 s |
| Indexação inicial de 72 chunks, após o aquecimento | 43,41 s |
| Reconstrução após retirada | 4,93 s |
| RAM Ollama e runner, maior working set amostrado | 854,21 MiB |
| RAM Ollama e runner, maior memória privada amostrada | 1.737,68 MiB |
| VRAM do modelo reportada pelo Ollama | 688,39 MiB |
| VRAM total da GPU, mediana antes do carregamento / pico amostrado | 888 / 1.645 MiB |

A medição de RAM soma os processos do ensaio. Memória privada mede comprometimento, e working set mede residência. São picos observados durante a amostragem. Houve 54 amostras antes do carregamento e 27 com o modelo residente e o runner incluído. A coleta do runner começou após identificá-lo como filho `llama-server` do Ollama temporário, portanto o pico instantâneo do carregamento a frio ficou fora dessa medição de RAM. A VRAM total também inclui a atividade gráfica do host. A indexação inicial e a reconstrução foram medidas uma vez, em fases diferentes da mesma execução.

## Integridade, retirada e decisão

- A origem recusou o certificado interno. As identidades do índice público e do banco de canário interno não tiveram acesso cruzado. O leitor do índice não conseguiu escrever. A referência de cada resultado pertenceu ao snapshot sintético aprovado e os canários não apareceram no índice ou nos resultados.
- A retirada de `azimute` durante a composição bloqueou a entrega. A busca seguinte também recusou a geração desatualizada. Três chunks retirados ainda estavam acessíveis à conta operacional no PostgreSQL antes da reconstrução. Após a troca transacional, a leitura SQL encontrou zero e a recuperação voltou a funcionar sem o projeto retirado. O teste mede visibilidade lógica. Páginas antigas, versões MVCC, WAL e backups exigem política de retenção e descarte própria.
- Uma retirada pode ocorrer entre o último HEAD bem-sucedido no Knowledge e a entrega. Contexto antigo foi descartado no objeto local de TEST quando a revisão mudou ou a requisição falhou. Continua pendente comprovar invalidação entre instâncias e expiração de memória e caches distribuídos.
- Para a próxima avaliação controlada, usar **consulta direta, top 3 por projeto e 10 chunks candidatos**. K=5 não elevou a cobertura neste conjunto. A única pergunta sem acerto nas duas variantes usava “coletivo” para buscar a chegada de ônibus. Um conjunto independente deve incluir vocabulário regional, consultas sem resposta, descrições longas e mais variação de relevância. As 24 perguntas sintéticas não estabelecem um limiar de qualidade para produção.

## Repetição

Na cópia do AI, execute `mvn -o -C test-compile` e depois `mvn -o -C -Dtest=PublicVectorSemanticTest surefire:test`. Use o [laboratório de snapshot/PGVector](i10-public-vector-test.md#repetição) e recrie a fixture antes de repetir a matriz. Carregue `projects` do JSON em um catálogo `studio_catalog` com V1, V3–V8 e V13 de TEST, com um perfil e documento sintéticos, os 24 registros publicados, os campos aprovados em `project_public_details`, o ID não publicado `reservado` e o marcador `INTERNAL_SEMANTIC_CANARY` apenas nos campos internos. A tabela privada de controle `internal_only` usa esse mesmo marcador. Configure as variáveis PRIVADAS do laboratório anterior e `PUBLIC_SEMANTIC_TEST_RUN=true`, `PUBLIC_SEMANTIC_MODEL_DIGEST` e `PUBLIC_SEMANTIC_REPORT`. Nenhuma senha ou CA de DEV serve a essa montagem.

Copie somente o manifesto e os blobs verificados do modelo para o diretório descartável `OLLAMA_MODELS`. Inicie `ollama serve` com `OLLAMA_HOST=127.0.0.1:19577`, `OLLAMA_NO_CLOUD=1` e `OLLAMA_CONTEXT_LENGTH=512`, junto das opções da tabela. Verifique versão e digest antes das chamadas. Para medir memória, use o working set e a memória privada do servidor e de seu runner, `size_vram` em `/api/ps` e `memory.used` do `nvidia-smi`. Registre o intervalo e o número de amostras.

O teste opt-in real passou em 1/1. Um recálculo independente verificou as métricas e os percentis dos 48 rankings. A regressão Maven offline passou em 45 testes e deixou 10 cenários opt-in fora dessa rodada. Os processos, a rede, o container, as cópias e as credenciais do ensaio foram descartados. O manifesto original do modelo local e o inventário de volumes permaneceram íntegros e os dois PostgreSQL persistentes continuaram saudáveis. O corpus interno de referência de 392 documentos e 545 chunks ficou fora das consultas e indexações do ensaio. O chat segue desabilitado em DEV e PROD e o G-01 permanece aberto.
