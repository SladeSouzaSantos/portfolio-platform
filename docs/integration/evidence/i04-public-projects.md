# I-04 — Listagem pública de projetos

O recorte acrescenta `GET /api/v1/public/projects` no Portfolio Knowledge Service, branch `pos-ia`, sobre `27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1`. O Portfolio Platform, branch `dev`, registra o [contrato e a fronteira BFF](../contracts/knowledge-service.md#listagem-pública-de-projetos-i-04).

## Matriz de cenários

| Registro no portfólio | Código-fonte | Resultado esperado na lista e no total |
|---|---|---|
| Publicado explicitamente | Público | Incluído com `id` e `name` |
| Publicado explicitamente | Privado | Incluído com `id` e `name` |
| Sem aprovação | Público | Excluído |
| Sem aprovação | Privado | Excluído |

O teste `PublicProjectResourceTest` usa quatro registros sintéticos. Confere o fechamento padrão sobre os registros da migração anterior, o conjunto exato de campos do JSON, `Cache-Control: no-store`, a primeira e a segunda página, páginas vazias com total preservado, limites de entrada, ausência de detalhe público e a leitura após revogação de uma publicação sintética. O GET interno é exercitado com os mesmos registros para verificar a conservação de seu DTO e sua visibilidade de código.

Na conclusão do I-04, o teste offline do Portfolio Platform confirmou que a página pública mínima não é aceita pelo parser interno e que a operação ainda estava fora da allowlist. Os dois contratos têm o mesmo envelope `page`, `size`, `total`, `items`. O [recorte posterior do BFF](i05-knowledge-public-dev.md) acrescentou a operação e o validador exclusivos, mantendo a rejeição pelo parser interno.

## Execução em 17/12/2026

| Verificação | Resultado |
|---|---|
| Knowledge Service, `mvn -o -B -ntp test` | 52 aprovados, incluindo os 2 testes da lista pública. As migrações V1–V7 foram aplicadas no ensaio |
| Portfolio Platform, `npm run test:bff` | 80 aprovados, incluindo integridade dos catálogos JSON, chaves de erro e código desconhecido |
| Laboratório de identidade, `node --test infra/identity/lab.test.mjs` | 3 aprovados, com o bloqueio `ISOLATION_REVIEW_REQUIRED` preservado |
| Portfolio Platform, `npm run lint` | Sem erros. Quatro avisos preexistentes no script local `guardModernizeDelegation.mjs`. O teste alterado passou também no lint direcionado, sem avisos |
| Portfolio Platform, TypeScript `--noEmit --incremental false` | Aprovado |

O Maven executou com Dev Services desabilitado e datasource explícito em loopback. O PostgreSQL 18.7 descartável usou `tmpfs` e porta dinâmica. O container foi removido após o teste. Os bancos persistentes de Knowledge e Vector permaneceram ativos e saudáveis. Os oito arquivos aplicados em `pos-ia` foram comparados por hash com a cópia que passou nos testes.

## Limites do aceite

- O contrato cobre a listagem de projetos. Detalhes, relações, referências a fontes, totalizadores globais, MCP e corpus têm revisão própria.
- DEV com HTTPS pelo BFF, perfil PROD, aprovação dos valores expostos (`id` e `name`) e publicação e retirada de registros reais dependem de homologação. O teste de retirada cobre somente uma nova leitura da lista Java após o commit de despublicação.
- A habilitação do resource é opt-in de build. O cliente padrão do BFF continua desabilitado. O Knowledge Studio continua demonstrativo.
