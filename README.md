# Portfolio Platform

Base modular em português do Brasil que reúne três projetos independentes. A estrutura semântica e o roteamento da Fase 01 foram preservados. A Home e a navegação compartilhada agora consomem os Design Tokens; as páginas dos módulos continuam apresentações iniciais, sem funcionalidades de negócio ou integração com backends.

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
│   ├── ModulePage.tsx
│   ├── ModuleNavigation.tsx
│   ├── NavigationLink.tsx
│   └── PlatformIntro.tsx
├── data/
│   └── modules.ts
├── styles/
│   └── design-tokens.css
└── utils/
    └── pt-BR.json
```

O Root Layout compartilha cabeçalho, navegação, região principal e rodapé. Há um único `main` identificado pelo título de cada página e um link para saltar diretamente ao conteúdo. `Navigation` é composto por `Sidebar`; `ModuleCard` representa cada módulo na home e `ModulePage` compartilha a apresentação das três páginas. `PlatformIntro` e `ModuleNavigation` compõem a Home, reutilizando `ModuleCard`. Somente `NavigationLink` é Client Component: usa `usePathname` para identificar a rota ativa com `aria-current="page"`. Os demais componentes continuam Server Components.

Os contratos e caminhos dos módulos ficam em `src/data/modules.ts`. Os textos ficam em `src/utils/pt-BR.json`. As descrições derivam dos briefings, requisitos e READMEs relacionados no [índice de UI/UX](docs/ui-ux/README.md), considerando os públicos de recrutamento, operação técnica e gestão do catálogo. Os nomes e subtítulos seguem o escopo da Fase 01. O texto “Volte ao início” reutiliza `AI_ACCESS_DENIED.action_label` do catálogo de Portfolio AI; as demais mensagens de estado dos catálogos existentes não se aplicam às páginas estáticas desta fase.

A documentação está organizada por produto em `docs/ui-ux/portfolio-ai/`, `docs/ui-ux/mcp-portfolio-server/` e `docs/ui-ux/portfolio-knowledge-service/`. Os prompts comuns ficam em `docs/ui-ux/instructions/`; a [base global do Design System](docs/ui-ux/design-system/design-briefing-global.md) centraliza as decisões compartilhadas e o [briefing da Home](docs/ui-ux/portfolio-platform/docs/design-briefing-home.md) documenta o Product Hub. Esses briefings orientam os tokens e sua aplicação inicial na Home e nas regiões compartilhadas; as interfaces internas dos produtos permanecem para as próximas etapas.

## Design Tokens e aparência

O Root Layout importa `globals.css`, que reúne o Tailwind CSS v4 e [design-tokens.css](src/styles/design-tokens.css). Home, navegação e rodapé usam a identidade neutra global. Os cards aplicam os escopos `portfolio-ai`, `mcp-console` e `knowledge-studio` por `data-module`, preservando as cores semânticas e os tokens compartilhados. Nenhuma cor absoluta é definida nos componentes.

Os estilos consomem cores, tipografia, espaçamentos, raios, bordas, sombras, foco e durações do Design System. Larguras de container e breakpoints utilizam os padrões já disponíveis no Tailwind, sem acrescentar escalas paralelas. Geist e Geist Mono são declaradas nos tokens com fallbacks; nenhum carregamento de fontes foi adicionado.

Light é o padrão sem atributo. O tema escuro acompanha `data-theme="dark"` no `html`; esta etapa não adiciona seletor de tema ou Theme Provider. Os tokens respeitam `prefers-reduced-motion`. A navegação permanece visível e se reorganiza em telas pequenas, sem menu que dependa de JavaScript. Os links preservam foco visível e áreas interativas de pelo menos o tamanho preferencial definido nos tokens. O favicon vazio nos metadados evita a requisição automática ao recurso demonstrativo removido.

## Validação

```sh
yarn tsc --noEmit
yarn eslint .
yarn build
git diff --check
git status --short
```

Valide também as quatro rotas, os links dos cards, a navegação compartilhada, o retorno ao início e o acesso por teclado. Consulte os erros de runtime no Next.js DevTools com o servidor de desenvolvimento ativo.
