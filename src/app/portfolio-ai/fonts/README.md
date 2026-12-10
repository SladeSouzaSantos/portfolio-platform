# Fontes locais do Portfolio AI

Geist e Geist Mono variáveis, versão interna **1.401**, copiadas sem alteração dos arquivos Latin distribuídos em `next@16.5.1/dist/next-devtools/server/font/`. As duas fontes já estavam instaladas no ambiente; nenhuma dependência foi adicionada. Os arquivos são versionados para que o build não dependa do diretório interno do Next.js nem de downloads futuros.

- `geist-latin.woff2`: 28.356 bytes; pesos 100–900.
- `geist-mono-latin.woff2`: 31.288 bytes; pesos 100–900.
- [manifest.json](manifest.json): origem, hashes SHA-256, versão, eixo e cobertura verificados com o leitor de fontes já incluído no Next.js.

O subconjunto Latin cobre todos os caracteres dos textos `AI_*` e do retorno à Home no catálogo atual. Textos futuros fora desse conjunto utilizarão os fallbacks configurados.

Licença SIL Open Font License 1.1, com o copyright de 2024 presente nos metadados dos binários. As cópias da licença foram obtidas dos diretórios oficiais [Geist](https://github.com/google/fonts/blob/main/ofl/geist/OFL.txt) e [Geist Mono](https://github.com/google/fonts/blob/main/ofl/geistmono/OFL.txt), em 10/12/2026: [geist-OFL.txt](geist-OFL.txt) e [geistmono-OFL.txt](geistmono-OFL.txt). Somente espaços finais foram normalizados nos textos das licenças. Projeto original: [vercel/geist-font](https://github.com/vercel/geist-font).

`../fonts.ts` usa `next/font/local`, `display: swap` e os pesos variáveis. As classes `variable` vinculam os nomes carregados aos tokens tipográficos existentes **somente** no wrapper de `CareerAssistant`. Não alteram `design-tokens.css`, `globals.css`, a fonte literal global `Geist` ou o Root Layout. O Next.js gera nomes de família próprios; isso evita que os arquivos carregados sejam aplicados incidentalmente às outras rotas. A pré-carga consta do payload de produção somente em `/portfolio-ai`.

As fontes são servidas pela própria aplicação. Não há chamada a Google Fonts no build ou no navegador. A API utilizada foi conferida na documentação distribuída com Next.js 16.5.1, em `node_modules/next/dist/docs/app/getting-started/fonts.md` e `app/api-reference/components/font.md`.
