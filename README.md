# Portfolio Platform

Base modular em português do Brasil que reúne três projetos independentes. A Fase 01 implementa somente a estrutura semântica, a componentização e o roteamento, sem funcionalidades de negócio ou integração com backends.

| Rota | Módulo | Subtítulo |
| --- | --- | --- |
| `/` | Portfolio Platform | Página inicial |
| `/portfolio-ai` | Portfolio AI | Intelligent Career Assistant |
| `/mcp-portfolio-server` | MCP Portfolio Server | Developer Console |
| `/portfolio-knowledge-service` | Portfolio Knowledge Service | Knowledge Studio |

## Desenvolvimento

Use as versões de Node.js compatíveis com as dependências instaladas e o Yarn 4.19.0 definido em `package.json`.

```sh
yarn install
yarn dev
```

A aplicação fica disponível em `http://localhost:3000` por padrão.

## Estrutura

```text
src/
├── app/
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx
│   ├── portfolio-ai/page.tsx
│   ├── mcp-portfolio-server/page.tsx
│   └── portfolio-knowledge-service/page.tsx
├── components/
│   ├── Header.tsx
│   ├── Navigation.tsx
│   ├── Sidebar.tsx
│   ├── Footer.tsx
│   ├── ModuleCard.tsx
│   └── ModulePage.tsx
├── data/
│   └── modules.ts
└── utils/
    └── pt-BR.json
```

O Root Layout compartilha cabeçalho, navegação, região principal e rodapé. Há um único `main` identificado pelo título de cada página e um link para saltar diretamente ao conteúdo. `Navigation` é composto por `Sidebar`; `ModuleCard` representa cada módulo na home e `ModulePage` compartilha a apresentação das três páginas. Os componentes da aplicação são Server Components, sem diretiva `use client`.

Os contratos e caminhos dos módulos ficam em `src/data/modules.ts`. Os textos ficam em `src/utils/pt-BR.json`. As descrições derivam dos briefings, requisitos e READMEs relacionados no [índice de UI/UX](docs/ui-ux/README.md), considerando os públicos de recrutamento, operação técnica e gestão do catálogo. Os nomes e subtítulos seguem o escopo da Fase 01. O texto “Volte ao início” reutiliza `AI_ACCESS_DENIED.action_label` do catálogo de Portfolio AI; as demais mensagens de estado dos catálogos existentes não se aplicam às páginas estáticas desta fase.

A documentação está organizada por produto em `docs/ui-ux/portfolio-ai/`, `docs/ui-ux/mcp-portfolio-server/` e `docs/ui-ux/portfolio-knowledge-service/`. Os prompts comuns ficam em `docs/ui-ux/instructions/`; a [base global do Design System](docs/ui-ux/design-system/design-briefing-global.md) centraliza as decisões compartilhadas e o [briefing da Home](docs/ui-ux/portfolio-platform/docs/design-briefing-home.md) documenta o Product Hub. Esses briefings são propostas do Módulo 02, sem aplicação visual nesta fase.

## Aparência nativa

`globals.css` fica reservado, sem regras ou importação pelo layout. O Tailwind permanece instalado e configurado em `next.config.ts`, mas não é utilizado e seu reset não é carregado. Não há fontes personalizadas, imagens demonstrativas ou estilos personalizados na interface. O favicon vazio nos metadados evita a requisição automática ao recurso demonstrativo removido.

## Validação

```sh
yarn tsc --noEmit
yarn eslint .
yarn build
git diff --check
git status --short
```

Valide também as quatro rotas, os links dos cards, a navegação compartilhada, o retorno ao início e o acesso por teclado. Consulte os erros de runtime no Next.js DevTools com o servidor de desenvolvimento ativo.
