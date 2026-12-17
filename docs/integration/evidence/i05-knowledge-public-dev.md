# I-05.1 · Listagem pública de projetos pelo BFF em DEV

O adapter público do Portfolio Platform parte de `dev@9a03a8c` e usa `GET /api/v1/public/projects` do Knowledge Service em `pos-ia@d57bec0d1f6c067de8b440b090c3bb4b4e8aed14`. O catálogo interno e as demais referências mantêm seus commits históricos. [Inventário](../references.json) · [Contrato BFF](../contracts/knowledge-service.md#adapter-bff-público).

## Resultado da homologação

| Controle | Evidência observada |
|---|---|
| HTTPS entre BFF e Java | Leitura completada com CA efêmera e certificado de loopback validado. A mesma conexão sem a CA foi rejeitada com `UNABLE_TO_VERIFY_LEAF_SIGNATURE` e devolveu `UPSTREAM_UNAVAILABLE` no BFF |
| Publicação e visibilidade de código | O registro publicado com código privado (`02`) e os publicados com código público (`04`, `05`) apareceram. Os não publicados de código público (`01`) e privado (`03`) ficaram fora dos itens e do total |
| Contrato, paginação e cache | Páginas de tamanho 2 retornaram `2 / 1 / 0` itens, total 3 e somente `id` e `name`. O Java enviou `Cache-Control: no-store` e o BFF usou `cache: no-store` em todas as consultas |
| Retirada de publicação | Após retirar `02` na fixture, a leitura seguinte mostrou `04` e `05`. As páginas passaram a `2 / 0 / 0` itens, total 2 |
| Operações bloqueadas | A sonda rejeitou catálogo interno, sumário, MCP e Portfolio AI antes de invocar fetch. O Java retornou 401 para HEAD na lista, GET no detalhe público inexistente e GET nas APIs de catálogo interno, administração e snapshot |
| Prazo e indisponibilidade | O prazo artificial de 1 ms devolveu `UPSTREAM_TIMEOUT`. Ao encerrar a JVM, a porta recusou a conexão e o BFF devolveu `UPSTREAM_UNAVAILABLE`. Cada controle fez uma tentativa |
| Respostas inválidas e cancelamento | A suíte offline rejeitou JSON malformado, mídia inesperada, campos privados extras, páginas incoerentes e IDs duplicados. Também comprovou interrupção da espera por timeout e cancelamento. Os cenários inválidos usaram fixtures |

A sessão JDBC do papel restrito apresentou TLS em `pg_stat_ssl`. A JVM, o banco e a rede do ensaio foram encerrados. Os bancos persistentes de Knowledge e Vector permaneceram saudáveis. A validação local aprovou 86 testes offline do BFF, três testes de identidade, TypeScript, build Next.js e ESLint sem erros, com quatro avisos preexistentes em `guardModernizeDelegation.mjs`. A inspeção pós-build de 23 arquivos JavaScript, 6 HTML e 29 RSC passou sem referências a destinos ou configurações internas.

## Escopo e reprodução

- Empacotar a revisão fixada fora do checkout Java com o Maven offline e o perfil `dev`. Habilitar `knowledge.public-projects-api.enabled` no build. Desabilitar as APIs local e administrativa, Basic Auth e o realm embutido. No runtime DEV, a propriedade do usuário do realm pode receber um valor descartável para satisfazer a expansão de configuração, com o realm desabilitado.
- Usar PostgreSQL 18.7 descartável, com porta dinâmica em loopback, armazenamento em `tmpfs` e TLS com SCRAM. Aplicar somente V1 e V3–V7 e montar um catálogo de cinco projetos sintéticos. A JVM usa um papel de leitura limitado às colunas `id`, `name` e `portfolio_published`, com `sslmode=verify-full`. O dono do banco descartável só prepara e altera a fixture. A JVM recebe o datasource explicitamente e opera com Dev Services e Flyway no startup desabilitados. [TLS no JDBC PostgreSQL](https://jdbc.postgresql.org/documentation/ssl/).
- Executar o Java exclusivamente por HTTPS em loopback, com uma CA efêmera e permissão HTTP restrita ao GET da lista. Configurar negação para as demais combinações de caminho e método. Usar a CA no processo Node do ensaio via `NODE_EXTRA_CA_CERTS`. Para o controle `untrusted`, iniciar o Node sem essa variável e com a validação TLS normal. [TLS no Quarkus](https://quarkus.io/guides/http-reference#ssl) · [Permissões HTTP do Quarkus](https://quarkus.io/guides/security-authorize-web-endpoints-reference).
- A [sonda](../../../tests/integration/knowledge-public-projects-dev.mts) recebe a origem HTTPS da instância e um modo. `read` espera IDs sintéticos `02`, `04` e `05`, com prefixo `public-probe-` e nomes `Synthetic project NN`. Também usa GETs protegidos e HEAD como controles negativos. `revoked` espera `04` e `05` após despublicar `02` no banco descartável. `timeout` usa prazo artificial de 1 ms com a JVM ativa. `unavailable` roda após encerrar a JVM. O cliente padrão mantém `BFF_INTEGRATION_ENABLED=false` em todos os modos.

```powershell
node --conditions=react-server --import ./tests/support/register-next-server-only.mjs tests/integration/knowledge-public-projects-dev.mts $origemHttpsDoEnsaio read
```

## Próximo recorte no Knowledge Studio visitante

O [CatalogTable](../../../src/components/knowledge-studio/CatalogTable.tsx) monta a tabela a partir de `CatalogRecord`, com filtros, ordenação e paginação sobre a coleção demonstrativa completa. O [KnowledgeStudio](../../../src/components/knowledge-studio/KnowledgeStudio.tsx) também entrega essa coleção ao painel e ao inspetor. A lista real precisa de um modelo de apresentação próprio, abastecido por uma página do BFF. [Consulta demonstrativa](../../../src/lib/knowledge-studio-demo.ts) · [Inspetor](../../../src/components/knowledge-studio/RecordInspector.tsx).

| Superfície existente | Suporte do contrato atual |
|---|---|
| Nome e identificador na coluna de registro | Usar `name` e `id`. Renderizar texto simples, sem abrir o inspetor demonstrativo |
| Total e controles de paginação | Usar `total`, `page`, `size` e `hasNext` do BFF. Reutilizar os tamanhos 5, 10 e 20 e manter a ordenação fixa por ID do Java |
| Visibilidade | A presença na lista confirma publicação do registro. A visibilidade de código-fonte permanece indisponível nesta projeção |
| Busca e ordenação por nome, filtros de visibilidade e qualidade | Exigem parâmetros e semântica globais no Java para consulta paginada. Excluir esses controles da lista real inicial |
| Classificação, informações de qualidade, evidências e vínculos | Exigem campos públicos autorizados no Java. Omitir até existir contrato, inclusive contagens de evidências |
| Seleção para inspeção, detalhes, painel e contagens de outros domínios | Manter na experiência demonstrativa correspondente. A lista real inicial é somente leitura, sem seleção para abrir registros sintéticos ou de demonstração |

Em I-07, o menor recorte é conectar apenas a área **Projetos** do visitante, integrando o adapter a uma rota GET de mesma origem dedicada e habilitada por operação. Reutilizar a estrutura de tabela, as classes, o cabeçalho, a paginação, os estados acessíveis, o foco e as transições existentes. Usar `no-store` também na resposta BFF e no cliente da lista. Cancelar requisições substituídas e descartar resultados tardios ao trocar de área ou página. Renderizar vazio, erro e carregamento com os catálogos existentes ou novas chaves JSON. Se uma publicação retirada tornar a página atual vazia, manter navegação de retorno com base no total atualizado. As áreas demonstrativas conservam seus próprios dados e sinalização.

A ativação ainda depende de aprovar os registros e campos reais, a configuração de DEV para a superfície BFF e o teste de retirada até a interface. A homologação de PROD, os demais contratos públicos e as permissões administrativas permanecem em seus gates.
