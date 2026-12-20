# I-10 · Snapshot público segregado em TEST

Bases `dev@90eebfd` no Platform, `pos-ia@101ade3` no Knowledge e `pos-ia@b6195c6` no Portfolio AI. O MCP ficou em `pos-ia@85c4593`. A matriz usou Java 25, Knowledge Quarkus 4.0.1, PostgreSQL 18 descartável com TLS/SCRAM e validação JDBC `verify-full`, certificados efêmeros próprios e projetos sintéticos. Os builds Maven foram offline. Consulte o [contrato versionado](../contracts/public-project-snapshot.md).

## Controles exercitados

| Controle | Resultado |
|---|---|
| Identidade e autorização | Acesso sem certificado falhou no transporte TLS. Certificados interno, catálogo e observador receberam 403 no endpoint público. Certificado público recebeu 403 no endpoint interno mesmo com header alegando outra role. O certificado interno obteve 200 em seu endpoint, com dados sintéticos |
| Privilégio JDBC | O papel exclusivo tem SELECT em resumo e demais colunas escolhidas na view. A ausência de acesso a `technical_summary`, à tabela de projetos e a UPDATE da revisão foi verificada por PostgreSQL |
| Campos e relacionamentos | Foram retornados somente os dados explícitos da projeção v2, com proveniência por campo e IDs canônicos. Os canários privados e os campos técnicos e links ficaram fora da resposta. Alterar resumos internos manteve bytes, revisão e ETag |
| Determinismo | Leituras repetidas produziram bytes idênticos e o mesmo ETag. Um HEAD com o ETag atual retornou 200 sem corpo, com no-store |
| Publicação e atualização | A aprovação de resumo mudou o documento e a revisão. Publicar projeto sintético o incluiu na listagem. O rollback da retirada não alterou a representação |
| Retirada e versões obsoletas | A retirada removeu o projeto e rejeitou GET e HEAD condicionais antigos com 412. O Problem Details padrão não contém o snapshot ou seu hash. Republicar conteúdo idêntico preservou os hashes por documento e criou nova revisão e novo ETag |
| Vazio e recuperação | Zero projetos publicados produziu snapshot válido. Nova publicação permitiu leitura em versão posterior |

A [sonda REST](../../../tests/integration/knowledge-public-snapshot-test.mjs) correu contra o Knowledge e PostgreSQL reais. Ela valida a propriedade do container antes de mudar o catálogo sintético. A montagem reutiliza as fixtures v1/v2 de projetos, aplica V13 apenas na cópia e usa o modelo de perfil de TEST. Para repetir, montar as cópias e o PostgreSQL com TLS conforme as [referências de TEST do Studio](../knowledge-studio-dev.md#preparar-o-knowledge-descartável), criar o papel `knowledge_public_snapshot_reader` com as permissões descritas no contrato, aplicar as migrations estruturais V1 e V3–V8, carregar os projetos sintéticos e aplicar a V13 da localização separada. A sonda espera a pasta ignorada `infra/identity/.local/i10-snapshot`, os três certificados de identidade, CA e observador em `tls-ready`, o identificador etiquetado em `container.id` e o serviço em `127.0.0.1:19554`.

O consumidor Java passou **3/3 testes JUnit**, com snapshot real, revalidação da versão vigente e recusa de 412, recusa do certificado interno e sete adulterações exercitadas offline. O teste também validou a integridade de um snapshot vazio já registrado. Para reproduzir, executar `mvn -o -C -Dtest=PublicProjectSnapshotTest test` na cópia AI com `SNAPSHOT_TEST_RUN=true`, `SNAPSHOT_TEST_TLS`, `SNAPSHOT_TEST_STORE_PASSWORD` e `SNAPSHOT_TEST_FIXTURE_DIR` configurados apenas para o ensaio.

## Limites

O ensaio homologa resolução de vigência no Knowledge e a fronteira de consumo do Portfolio AI. Uma cópia já entregue não pode ser recolhida pela API. Uma futura entrega baseada em índice ou memória precisa invalidar gerações, contexto e respostas em voo. O plano de indexação pública separa geração, manifesto, credenciais e filtros de recuperação. [Plano de RAG público](../portfolio-ai-public-rag-plan.md).

O processo Java, container, rede e arquivos efêmeros do ensaio foram removidos. O inventário de volumes permaneceu igual e os dois PostgreSQL de DEV continuaram saudáveis. A implantação do perfil, retenção de memória, orçamento e autorização da geração de embeddings continuam pendentes. O manifesto interno de 392 documentos e 545 chunks permanece conforme a evidência anterior. Este ensaio não consultou ou modificou seu índice e não executou ingestão, embeddings ou inferência. O G-01 e o chat mantêm o checkpoint anterior.
