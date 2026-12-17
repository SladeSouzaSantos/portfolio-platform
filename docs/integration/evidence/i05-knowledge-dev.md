# I-05.1 · Primeira leitura real do Knowledge em DEV

**Resultado** · O adapter server-side executou `GET /api/v1/catalog/projects` por HTTPS com verificação de certificado, sobre três projetos sintéticos. O navegador e o cliente BFF padrão continuam fora desse fluxo. A prova cobre o transporte e o contrato de uma leitura interna, sem homologar publicação do catálogo, autenticação administrativa ou PROD.

## Origem e alcance

- Backend `pos-ia@27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1`, Java 25 e Quarkus 4.0.1. Build Maven offline, no perfil DEV, a partir de uma cópia do commit fixado. O checkout original e seus bancos persistentes ficaram fora do ensaio.
- O Resource exige a flag de build `knowledge.local-api.enabled` e a rota de catálogo observada não exige a role administrativa. A configuração descartável habilitou Catalog no build e desabilitou a API administrativa, Basic e o realm embutido. A permissão HTTP do Quarkus permitiu apenas `GET /api/v1/catalog/projects`. A JVM escutou em `127.0.0.1`, numa porta efêmera, exclusivamente por HTTPS. [Contrato Java](../contracts/knowledge-service.md#catalog-api) · [Regras de autorização do Quarkus](https://quarkus.io/guides/security-authorize-web-endpoints-reference)
- O PostgreSQL 18.7 já disponível executou num container descartável com armazenamento em memória, rede própria e publicação em loopback. Foram aplicados apenas os cinco arquivos estruturais V1 e V3–V6, sem o seed V2. Três linhas sintéticas foram inseridas no catálogo. A JVM autenticou-se como um papel independente sem privilégio administrativo, limitado a `SELECT` nas três tabelas necessárias. O PostgreSQL exigiu TLS e SCRAM. O JDBC usou `sslmode=verify-full` e as sessões desse papel foram confirmadas em `pg_stat_ssl`. [Verificação TLS no JDBC PostgreSQL](https://jdbc.postgresql.org/documentation/ssl/)
- As chaves e a CA efêmeras foram geradas em diretório privado ignorado pelo Git. Java e PostgreSQL usaram certificados separados para loopback. A confiança do Node foi restrita ao processo da sonda, sem alteração da confiança do Windows, do Docker Desktop ou de `.env.local`. [TLS HTTP no Quarkus](https://quarkus.io/guides/http-reference#ssl)

## Evidência observada

| Controle | Resultado |
|---|---|
| Conectividade BFF → Java | Três GETs completados pelo adapter, sobre o listener HTTPS verificado |
| Contrato e paginação | Com tamanho 2, as páginas retornaram 2, 1 e 0 itens. A validação de metadados, DTOs e conversão de índice do adapter passou |
| Projeção mínima | Itens apresentaram somente `id` e `name`, com paginação derivada. Total do catálogo, visibilidade de código e demais campos ficaram fora da projeção |
| Negação da superfície não aprovada | O controle `HEAD` na mesma rota retornou 403 com certificado verificado. Transporte do ensaio recusou as operações Knowledge summary, MCP e AI antes de qualquer tentativa de rede. O cliente BFF padrão devolveu `INTEGRATION_DISABLED` |
| Deadline | Com orçamento artificial de 1 ms no processo de prova, o adapter devolveu `UPSTREAM_TIMEOUT` após uma tentativa, sem replay. Esse valor não é um limite operacional proposto |
| Indisponibilidade | Após encerrar a JVM descartável e confirmar a porta livre, o adapter devolveu `UPSTREAM_UNAVAILABLE` após uma tentativa |
| Respostas inválidas e erros HTTP | Fixtures continuam cobrindo DTO inválido, erro HTTP sanitizado, cancelamento e fallback traduzido. Nenhum payload real foi corrompido para simular falha |

A JVM, o banco, a rede e os arquivos temporários foram removidos após a prova. Os PostgreSQL persistentes de Knowledge e Vector continuavam saudáveis na inspeção final. A regressão local aprovou 79 testes BFF e três testes do laboratório, além de TypeScript e lint dos arquivos da sonda.

## Como repetir a sonda aprovada

A [sonda](../../../tests/integration/knowledge-projects-dev.mts) recebe a origem HTTPS efêmera e um modo. Use-a somente após conferir que a origem pertence à instância DEV descartável, com as mesmas regras acima e o catálogo sintético. O modo `read` compara as três páginas sintéticas esperadas. `timeout` usa a instância ainda disponível e `unavailable` roda somente após a parada da JVM e a verificação de porta livre. Todos os modos mantêm `BFF_INTEGRATION_ENABLED=false`.

```powershell
node --conditions=react-server --import ./tests/support/register-next-server-only.mjs tests/integration/knowledge-projects-dev.mts $origemHttpsDoEnsaio read
```

Forneça o arquivo da CA temporária via `NODE_EXTRA_CA_CERTS` apenas ao processo de teste. O [loader compartilhado](../../../tests/support/register-next-server-only.mjs) resolve a marca server-only original do Next.js. A suíte offline usa [seu próprio loader](../../../tests/bff/register-server-only.mjs), que continua bloqueando o fetch global. A sonda restringe a rede a `knowledge.projects`, ao método GET e à origem HTTPS do ensaio.

## Pendências para o Studio

A API interna não estabelece visibilidade pública por registro, campo, relacionamento ou total. A marca de visibilidade de código no Java não resolve essa política. Para o Studio público, o próximo recorte deve aprovar e testar um contrato de projeção pública no Knowledge (I-04), inclusive filtragem, totais e paginação após o filtro. Para o Studio administrativo, os gates de identidade, sessão, delegação, operação e objeto de I-03/I-06 continuam obrigatórios. O transporte normal do BFF e a UI demonstrativa permanecem inalterados. [Roadmap](../roadmap.md)
