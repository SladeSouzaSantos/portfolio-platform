# I-07 · Listagem visitante ponta a ponta em DEV

O Portfolio Platform parte de `dev@e71fc55`. O Knowledge Service executado veio de `pos-ia@d57bec0d1f6c067de8b440b090c3bb4b4e8aed14`, empacotado em Maven offline, Java 25 e Quarkus 4.0.1. O Next.js 16.5.1 e o PostgreSQL 18.7 descartável usaram portas locais dinâmicas. [Reprodução em DEV](../knowledge-studio-dev.md).

## Caminho verificado

O navegador consultou o Next.js pelo `GET /api/knowledge/public/projects`, na mesma origem. O BFF fez o GET fixo por HTTPS, confiando na CA efêmera fornecida somente ao processo Node. O Java usou JDBC com `verify-full` e papel limitado às colunas da projeção. A sessão desse papel apresentava TLS em `pg_stat_ssl`. As bases persistentes de Knowledge e Vector ficaram fora do ensaio.

## Playwright com o serviço real

| Controle | Resultado observado |
|---|---|
| Desktop e mobile | Chromium em 1440×900 e 390×844, nos temas claro e escuro. A tabela ficou visível sem transbordamento da página. A navegação funcionou com movimento padrão e com redução de movimento |
| Leitura e paginação | A primeira página exibiu 5 projetos e a segunda exibiu 1, com total público 6. O contrato de rede entregou somente `id` e `name` por item. O projeto publicado com código privado apareceu. Os dois projetos sem publicação ficaram fora da tabela e do total |
| Cache e retirada | O GET respondeu com `no-store`. O refresh na página 2 após a retirada do ID sintético `studio-test-08` recebeu total 5 e página vazia, voltou à página 1 e exibiu apenas os cinco registros restantes |
| Vazio e recuperação | A retirada de todas as publicações da fixture exibiu o estado vazio com HTTP 200. A restauração da fixture devolveu o total 6 |
| Falha de resposta | A revogação temporária das permissões de leitura no PostgreSQL descartável produziu HTTP 502 com `UPSTREAM_HTTP_ERROR` e texto do catálogo. A interface permaneceu recuperável após restabelecer as permissões |
| Atualização e timeout | Com um lock temporário na tabela sintética, o Playwright observou o estado de atualização e depois HTTP 504 com `UPSTREAM_TIMEOUT`, usando deadline de 3 s no ensaio |
| Cancelamento e teclado | Com outra consulta pendente, a navegação por teclado para Dashboard abortou o fetch do navegador (`net::ERR_ABORTED`), moveu o foco ao título e manteve a área demonstrativa isolada |
| Indisponibilidade e fronteira | Com a JVM encerrada, o Studio exibiu o erro localizado de disponibilidade após HTTP 503 `UPSTREAM_UNAVAILABLE`. HEAD e POST receberam 405, e parâmetros duplicados receberam 400 |

Cada falha foi provocada na infraestrutura descartável. O cancelamento demonstra que a interface interrompeu a espera. A retirada foi verificada na próxima leitura da lista, por atualização explícita, com remoção da página que deixou de existir.

## Controle de produção

O build de produção foi iniciado em loopback com a chave DEV explicitamente ligada. A rota respondeu 404 com `INTEGRATION_DISABLED` e `Cache-Control: no-store`. A inspeção de JavaScript, HTML e RSC confirmou a fronteira do bundle público. A integração administrativa e os demais clientes continuam bloqueados.

## Verificação final

- 89 testes BFF offline e 3 testes do laboratório de identidade aprovados. TypeScript, build Next.js, verificação da fronteira `server-only` e inspeção dos artefatos públicos aprovados.
- ESLint sem erros, com quatro avisos preexistentes em `guardModernizeDelegation.mjs`. `git diff --check` aprovado.
- O servidor Next.js já aberto foi preservado. O ensaio usou outra cópia da aplicação, com as dependências instaladas. O Next.js de teste, a JVM, o container, a rede e o material TLS do ensaio foram removidos. Os PostgreSQL persistentes continuaram saudáveis.
