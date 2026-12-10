# Portfolio Platform

Base modular em português do Brasil que reúne três projetos independentes. A estrutura semântica e o roteamento da Fase 01 foram preservados. A Home e a navegação compartilhada consomem os Design Tokens. O Portfolio AI apresenta a implementação do Premium Concept aprovado no Figma, com demonstração conversacional interativa local; MCP Portfolio Server e Portfolio Knowledge Service mantêm suas apresentações iniciais. Não há integração com backends.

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

O [índice geral de UI/UX](ui-ux/README.md) separa a documentação em `ui-ux/docs/` das exportações de protótipos em `ui-ux/prototypes/`. React, Next.js e Tailwind CSS compõem a implementação definitiva em `src/`; `public/` é reservado aos recursos estáticos efetivamente utilizados. Google Stitch e Figma registram a exploração visual. O Premium Concept do Portfolio AI foi autorizado para implementação nesta atividade; seu código foi adaptado à arquitetura existente, sem importação automática dos protótipos. A homologação visual final pelo usuário permanece pendente.

```text
src/
├── app/
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx
│   ├── portfolio-ai/
│   │   ├── page.tsx
│   │   ├── fonts.ts
│   │   └── fonts/
│   ├── mcp-portfolio-server/page.tsx
│   └── portfolio-knowledge-service/page.tsx
├── components/
│   ├── Header.tsx
│   ├── Navigation.tsx
│   ├── Sidebar.tsx
│   ├── Footer.tsx
│   ├── ErrorModal.tsx
│   ├── ModuleCard.tsx
│   ├── ModulePage.tsx
│   ├── ModuleNavigation.tsx
│   ├── NavigationLink.tsx
│   ├── PlatformIntro.tsx
│   └── portfolio-ai/
│       ├── CareerAssistant.tsx
│       ├── CareerContext.tsx
│       ├── DemoConversationFlow.tsx
│       ├── Conversation.tsx
│       ├── UserMessage.tsx
│       ├── AssistantMessage.tsx
│       ├── CopyResponseButton.tsx
│       ├── MessageComposer.tsx
│       └── AssistantIcon.tsx
├── data/
│   ├── modules.ts
│   └── portfolio-ai-demo.ts
├── styles/
│   └── design-tokens.css
└── utils/
    └── pt-BR.json
```

O Root Layout compartilha cabeçalho, navegação, região principal e rodapé. Há um único `main` identificado pelo título de cada página e um link para saltar diretamente ao conteúdo. `Navigation` é composto por `Sidebar`; `ModuleCard` representa cada módulo na home e `ModulePage` compartilha a apresentação de MCP Portfolio Server e Portfolio Knowledge Service. `PlatformIntro` e `ModuleNavigation` compõem a Home, reutilizando `ModuleCard`. `NavigationLink` é Client Component e usa `usePathname` para identificar a rota ativa com `aria-current="page"`. O `ErrorModal` compartilhado também é Client Component: utiliza `dialog` nativo, visibilidade controlada, fechamento por botão/ESC e gerenciamento de foco. Sua existência não significa integração nas páginas dos módulos. No Portfolio AI, o controlador local, a cópia e o composer são Client Components. `CareerAssistant` e a composição das mensagens permanecem no servidor; a conversa chega ao controlador como `children` tipado com `ReactNode`.

Os contratos e caminhos dos módulos ficam em `src/data/modules.ts`. Os textos ficam em `src/utils/pt-BR.json`. As descrições derivam dos briefings, requisitos e READMEs relacionados no [índice de UI/UX](ui-ux/docs/README.md), considerando os públicos de recrutamento, operação técnica e gestão do catálogo. Os nomes e subtítulos seguem o escopo da Fase 01. O texto “Volte ao início” reutiliza `AI_ACCESS_DENIED.action_label` do catálogo de Portfolio AI. As mensagens aplicáveis de demonstração, composer e cópia também foram reutilizadas no catálogo da aplicação, sem alterar o catálogo documental original.

A documentação está organizada por produto em `ui-ux/docs/portfolio-ai/`, `ui-ux/docs/mcp-portfolio-server/` e `ui-ux/docs/portfolio-knowledge-service/`. Os prompts comuns ficam em `ui-ux/docs/instructions/`; a [base global do Design System](ui-ux/docs/design-system/design-briefing-global.md) centraliza as decisões compartilhadas e o [briefing da Home](ui-ux/docs/portfolio-platform/docs/design-briefing-home.md) documenta o Product Hub. Esses briefings orientam os tokens e sua aplicação; funcionalidades integradas dos produtos permanecem para as próximas etapas.

O fluxo documental cobre discovery e refinamento, engenharia de prompts, UX Writing, Design System, Design Tokens, acessibilidade, prototipação, implementação e validação. Consulte as [responsabilidades e fontes de cada etapa](ui-ux/README.md#etapas-e-fontes-de-verdade) e o [processo de revisão dos protótipos](ui-ux/prototypes/README.md). Requisitos, diagramas e catálogos preservam seu conteúdo; os status históricos das aulas não substituem o estado atual do código.

## Portfolio AI — demonstração conversacional

A rota `/portfolio-ai` mantém os metadados e compõe `CareerAssistant`, com `DemoConversationFlow`, `Conversation`, `UserMessage`, `AssistantMessage` e `MessageComposer`. Os dados tipados ficam em [portfolio-ai-demo.ts](src/data/portfolio-ai-demo.ts), separados da apresentação. A entrada apresenta o estado vazio AI-S01, a descrição e uma pergunta sugerida. A seleção preenche e focaliza o composer; o envio explícito troca a apresentação pela conversa ilustrativa AI-S11. A resposta anterior foi preservada, sem resposta de IA real ou afirmações sobre competências de Pedro Santos. Os textos ficam no catálogo da aplicação; os catálogos originais de UX Writing permanecem preservados.

`CopyResponseButton` copia somente o conteúdo textual da resposta, incluindo os avisos ilustrativos, títulos e listas. Utiliza a Clipboard API, com feedback de sucesso ou falha em região de status; uma falha orienta a seleção manual. A cópia exige suporte e permissão do navegador em contexto seguro (HTTPS ou localhost). Durante a operação, bloqueia solicitações duplicadas sem remover o foco do botão.

`DemoConversationFlow` mantém rascunho, visibilidade da conversa e feedback com estado local do React. Somente a pergunta demonstrativa exata, desconsiderando espaços nas extremidades, apresenta a resposta predefinida. Perguntas diferentes recebem uma orientação sobre a ausência de integração, preservando o rascunho e qualquer conversa já exibida. Conteúdo vazio ou apenas espaços é rejeitado com feedback associado ao campo e `aria-invalid`. Não há limite numérico documentado, por isso não foi criado `maxLength`.

O composer recebe valor, descrição, disponibilidade, referência de foco, validação, feedback e callbacks por Props tipadas. O botão de envio permite acionar a validação local; nenhuma pergunta inválida é processada. Enter no campo mantém a quebra de linha nativa, e o envio é feito pelo botão. As mudanças são anunciadas em região de status. “Nova conversa” remove as mensagens e o estado de cópia, limpa o campo e restaura seu foco. Recarregar a página retorna ao início, sem persistência, endpoint, streaming ou espera artificial.

A interface reaproveita o Root Layout e sua navegação. `CareerContext` organiza a identificação, o público, a finalidade, o aviso demonstrativo e o retorno à Home no servidor. A região `data-module="portfolio-ai"` usa Grid em duas colunas a partir de `xl` e empilha as regiões em telas menores. A leitura deriva de `12 × --ds-space-4xl` (48rem, aproximadamente 768px na fonte padrão), com contexto flexível e intervalo de 64px. Pergunta e resposta usam tipografia e separadores, sem balão ou card envolvente. O composer permanece no fluxo natural. Os estados positivos de envio/reinício são anunciados sem acrescentar um bloco visual; validação e orientação de pergunta não suportada permanecem visíveis.

Geist e Geist Mono são carregadas por `next/font/local` exclusivamente no wrapper do Portfolio AI. Os arquivos locais, as licenças e a procedência ficam em [fonts/](src/app/portfolio-ai/fonts/README.md). Não há download de fontes durante o build nem requisições a CDNs. Header, navegação, Footer e os demais produtos conservam a tipografia e a composição anteriores. Os tokens não foram modificados. O Stitch, a baseline e os frames premium foram preservados. Consulte o [relatório de implementação e comparação visual](ui-ux/prototypes/portfolio-ai/figma/implementation/README.md), com capturas, adaptações, testes e pendências de homologação.

## Isolamento dos protótipos

O [protótipo original de Portfolio AI](ui-ux/prototypes/portfolio-ai/stitch/career_assistant.html) é mantido no repositório como referência. Ele não é importado pela aplicação nem servido por uma rota ou por `public/`. A configuração do TypeScript exclui `ui-ux/prototypes/` da descoberta automática; o ESLint ignora esse diretório e o Tailwind CSS v4 usa `@source not` em `globals.css` para impedir a geração de utilitários a partir das exportações. Importações explícitas poderiam reintroduzir arquivos excluídos no TypeScript; mantenha a separação ao evoluir a aplicação.

Não há configuração dedicada de testes automatizados nem pipeline de CI/CD versionado no projeto. Futuras configurações devem preservar a análise de `src/`, excluir exportações da descoberta de código executável e publicar somente os artefatos da aplicação. Não adicionar os protótipos ao `.gitignore` nem copiar seu código ou dependências para produção automaticamente.

## Design Tokens e aparência

O Root Layout importa `globals.css`, que reúne o Tailwind CSS v4 e [design-tokens.css](src/styles/design-tokens.css). Home, navegação e rodapé usam a identidade neutra global. Os cards aplicam os escopos `portfolio-ai`, `mcp-console` e `knowledge-studio` por `data-module`, preservando as cores semânticas e os tokens compartilhados. Nenhuma cor absoluta é definida nos componentes.

Os estilos consomem cores, tipografia, espaçamentos, raios, bordas, sombras, foco e durações do Design System. Larguras de container e breakpoints utilizam os padrões já disponíveis no Tailwind, sem acrescentar escalas paralelas. Geist e Geist Mono são declaradas nos tokens com fallbacks. O carregamento local é restrito ao Portfolio AI; as demais regiões e rotas mantêm os fallbacks anteriores.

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
