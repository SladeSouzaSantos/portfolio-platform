# Portfolio Platform

Base modular em português do Brasil que reúne três projetos independentes. A estrutura semântica e o roteamento da Fase 01 foram preservados. A Home e a navegação compartilhada consomem os Design Tokens. O Portfolio AI apresenta a demonstração conversacional local baseada no Premium Concept aprovado no Figma. O MCP Portfolio Server oferece um Developer Console demonstrativo com catálogo, parâmetros, resultados e histórico em memória. O Portfolio Knowledge Service apresenta o [Knowledge Studio demonstrativo](ui-ux/prototypes/portfolio-knowledge-service/README.md), com consulta pública, prévia administrativa com Login/Logout, indicadores calculados, oito áreas, filtros, seleção e inspeção de fixtures fictícias. Não há integração com backends.

| Rota | Módulo | Subtítulo |
| --- | --- | --- |
| `/` | Portfolio Platform | Página inicial |
| `/portfolio-ai` | Portfolio AI | Intelligent Career Assistant |
| `/mcp-portfolio-server` | MCP Portfolio Server | Developer Console |
| `/portfolio-knowledge-service` | Portfolio Knowledge Service | Knowledge Studio |

## Desenvolvimento

A atmosfera compartilhada utiliza WebGL nativo com shader local, fallback CSS e pausa persistida. “Preferências de aparência e acessibilidade” fica após o ThemeToggle e abre um painel com os switches “Fundo animado” e “Reduzir movimento”. A redução efetiva combina a escolha manual com `prefers-reduced-motion`, pausa o fundo sem apagar sua preferência individual e desativa animações decorativas. As escolhas persistem localmente e sincronizam entre abas; um script resolve o movimento antes da pintura. O rodapé permanece sem controles de movimento. O painel e o menu responsivo compartilham a expansão reversível GSAP, com texto sem deformação. A troca intencional de tema mantém sua revelação circular quando o movimento está habilitado. Consulte a [arquitetura ambiental](ui-ux/prototypes/portfolio-platform/ambient-theme-refinement/README.md), as [transições direcionais](ui-ux/prototypes/portfolio-platform/directional-page-transitions/README.md) e o [refinamento atual das preferências](ui-ux/prototypes/portfolio-platform/appearance-preferences/README.md).

A consolidação visual adiciona switch sol/lua, indicador desktop contínuo, transições reais do App Router, entrada escalonada da Home e superfícies translúcidas nos cards e no contorno externo do chat. Referências, comportamento atual do tema, acessibilidade e evidências: [refinamento final da experiência](ui-ux/prototypes/portfolio-platform/final-experience-refinement/README.md).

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
│   ├── DesktopNavigation.tsx
│   ├── RouteTransition.tsx
│   ├── HomeEntrance.tsx
│   ├── ResponsiveNavigation.tsx
│   ├── ResponsiveNavigationMotion.tsx
│   ├── ExpandingPanelMotion.tsx
│   ├── MenuIcon.tsx
│   ├── Sidebar.tsx
│   ├── Footer.tsx
│   ├── ErrorModal.tsx
│   ├── ModuleCard.tsx
│   ├── ModulePage.tsx
│   ├── ModuleNavigation.tsx
│   ├── NavigationLink.tsx
│   ├── ThemeToggle.tsx
│   ├── AmbientBackground.tsx
│   ├── AppearancePreferences.tsx
│   ├── Tooltip.tsx
│   ├── PlatformIntro.tsx
│   └── portfolio-ai/
│       ├── CareerAssistant.tsx
│       ├── CareerMotion.tsx
│       ├── CareerMotionEffects.tsx
│       ├── CareerContext.tsx
│       ├── DemoConversationFlow.tsx
│       ├── Conversation.tsx
│       ├── UserMessage.tsx
│       ├── AssistantMessage.tsx
│       ├── AssistantBubble.tsx
│       ├── AssistantProcessing.tsx
│       ├── AssistantReply.tsx
│       ├── CopyResponseButton.tsx
│       ├── MessageComposer.tsx
│       └── AssistantIcon.tsx
├── data/
│   ├── modules.ts
│   └── portfolio-ai-demo.ts
├── lib/
│   ├── theme.ts
│   ├── theme-transition.ts
│   ├── ambient-preference.ts
│   ├── motion-preference.ts
│   ├── ambient-renderer.ts
│   └── ambient-shaders.ts
├── styles/
│   └── design-tokens.css
└── utils/
    └── pt-BR.json
```

O Root Layout compartilha cabeçalho, navegação, região principal e rodapé. Há um único `main` identificado pelo título de cada página e um link para saltar diretamente ao conteúdo. `Navigation` é composto por `Sidebar`; `ModuleCard` representa cada módulo na Home e `ModulePage` mantém a apresentação inicial de Portfolio Knowledge Service. `PlatformIntro` e `ModuleNavigation` compõem a Home, reutilizando `ModuleCard`. `NavigationLink` usa `usePathname` para identificar a rota ativa com `aria-current="page"`. O `ErrorModal` compartilhado utiliza `dialog` nativo, visibilidade controlada, fechamento por botão/ESC e gerenciamento de foco; sua existência não significa integração nas páginas. No Portfolio AI, controlador, cópia e composer são Client Components; `CareerAssistant` e as mensagens permanecem no servidor. No MCP, a página e os metadados permanecem no servidor e compõem o controlador local `DeveloperConsole`.

Os contratos e caminhos dos módulos ficam em `src/data/modules.ts`. Os textos ficam em `src/utils/pt-BR.json`. As descrições derivam dos briefings, requisitos e READMEs relacionados no [índice de UI/UX](ui-ux/docs/README.md), considerando os públicos de recrutamento, operação técnica e gestão do catálogo. Os nomes e subtítulos seguem o escopo da Fase 01. O texto “Volte ao início” reutiliza `AI_ACCESS_DENIED.action_label` do catálogo de Portfolio AI. As mensagens aplicáveis de demonstração, composer e cópia também foram reutilizadas no catálogo da aplicação, sem alterar o catálogo documental original.

A documentação está organizada por produto em `ui-ux/docs/portfolio-ai/`, `ui-ux/docs/mcp-portfolio-server/` e `ui-ux/docs/portfolio-knowledge-service/`. Os prompts comuns ficam em `ui-ux/docs/instructions/`; a [base global do Design System](ui-ux/docs/design-system/design-briefing-global.md) centraliza as decisões compartilhadas e o [briefing da Home](ui-ux/docs/portfolio-platform/docs/design-briefing-home.md) documenta o Product Hub. Esses briefings orientam os tokens e sua aplicação; funcionalidades integradas dos produtos permanecem para as próximas etapas.

O fluxo documental cobre discovery e refinamento, engenharia de prompts, UX Writing, Design System, Design Tokens, acessibilidade, prototipação, implementação e validação. Consulte as [responsabilidades e fontes de cada etapa](ui-ux/README.md#etapas-e-fontes-de-verdade) e o [processo de revisão dos protótipos](ui-ux/prototypes/README.md). Requisitos, diagramas e catálogos preservam seu conteúdo; os status históricos das aulas não substituem o estado atual do código.

## Portfolio AI — demonstração conversacional

A rota `/portfolio-ai` mantém os metadados e compõe `CareerAssistant`, com `DemoConversationFlow`, `Conversation`, `UserMessage`, `AssistantMessage` e `MessageComposer`. Os dados tipados ficam em [portfolio-ai-demo.ts](src/data/portfolio-ai-demo.ts), separados da apresentação. A entrada apresenta o estado vazio AI-S01, a descrição e uma pergunta sugerida. A seleção preenche e focaliza o composer; o envio explícito troca a apresentação pela conversa ilustrativa AI-S11. A resposta anterior foi preservada, sem resposta de IA real ou afirmações sobre competências de Pedro Santos. Os textos ficam no catálogo da aplicação; os catálogos originais de UX Writing permanecem preservados.

`CopyResponseButton` apresenta somente um ícone em todas as larguras e copia o conteúdo textual integral da resposta, incluindo avisos ilustrativos, títulos e listas. Utiliza a Clipboard API, com processamento, confirmação após sucesso efetivo e erro anunciados em região de status. O `Tooltip` compartilhado fornece descrição por hover e foco, pode ser dispensado por Escape e se mantém no viewport com texto ampliado. A falha orienta seleção manual. A cópia exige suporte e permissão do navegador em contexto seguro (HTTPS ou localhost). Durante a operação, bloqueia solicitações duplicadas sem remover o foco; as dimensões do botão permanecem estáveis.

`DemoConversationFlow` mantém rascunho, visibilidade da conversa e feedback com estado local do React. Somente a pergunta demonstrativa exata, desconsiderando espaços nas extremidades, apresenta a resposta predefinida. Perguntas diferentes recebem uma orientação sobre a ausência de integração, preservando o rascunho e qualquer conversa já exibida. Conteúdo vazio ou apenas espaços é rejeitado com feedback associado ao campo e `aria-invalid`. Não há limite numérico documentado, por isso não foi criado `maxLength`.

O composer recebe valor, descrição, disponibilidade, referência de foco, validação, feedback e callbacks por Props tipadas. O botão de envio permite acionar a validação local; nenhuma pergunta inválida é processada. Enter no campo mantém a quebra de linha nativa, e o envio é feito pelo botão. As mudanças são anunciadas em região de status. “Nova conversa” remove as mensagens e o estado de cópia, limpa o campo e restaura seu foco. Recarregar a página retorna ao início, sem persistência, endpoint, streaming ou espera artificial.

A interface reaproveita o Root Layout e sua navegação. `CareerContext` organiza a identificação, o público, a finalidade, o aviso demonstrativo e o retorno à Home no servidor. A região `data-module="portfolio-ai"` usa Grid em duas colunas a partir de `xl` e empilha as regiões em telas menores. A leitura deriva de `12 × --ds-space-4xl` (48rem, aproximadamente 768px na fonte padrão), com contexto flexível e intervalo de 64px. A conversa é uma lista ordenada de mensagens: pergunta em balão de marca à direita e resposta rica em um único balão neutro à esquerda, ambos com raios assimétricos. A cópia integra o cabeçalho da resposta e ocupa apenas um ícone com nome acessível em todas as larguras, com tooltip por hover e foco. Cabeçalho da conversa, mensagens e composer são regiões visualmente separadas, sem card externo envolvendo todo o fluxo. A apresentação inicial, as mensagens e os controles recebem microinterações e entradas coordenadas. O contexto adicional permanece disponível em um `details` nativo. O composer permanece no fluxo natural. Os estados positivos de envio/reinício são anunciados sem acrescentar um bloco visual; validação e orientação de pergunta não suportada permanecem visíveis. Consulte o [refinamento dos balões e do topo responsivo](ui-ux/prototypes/portfolio-ai/chat-bubbles-refinement/README.md) para as adaptações e evidências atuais.

Geist e Geist Mono são carregadas por `next/font/local` no wrapper do Portfolio AI. Os arquivos locais, as licenças e a procedência ficam em [fonts/](src/app/portfolio-ai/fonts/README.md). O Developer Console reutiliza esses mesmos arquivos em sua própria declaração de fontes, sem alterar a implementação aprovada do AI. Não há download de fontes durante o build nem requisições a CDNs. Header, Footer, Home e Knowledge Service conservam sua tipografia anterior. Cores e escalas existentes dos tokens foram preservadas. O Stitch, a baseline e os frames premium foram preservados. Consulte o [relatório da implementação Figma](ui-ux/prototypes/portfolio-ai/figma/implementation/README.md), que registra a etapa histórica anterior ao refinamento de motion.

O [refinamento de motion e experiência](ui-ux/prototypes/portfolio-ai/motion-refinement/README.md) evolui a proposta anterior com autorização da atividade 10. `CareerMotion` preserva o HTML e o foco; `CareerMotionEffects` carrega GSAP, SplitText e CustomEase sob demanda somente no AI, com `useGSAP`, escopo local e cleanup. Se o chunk falhar, os controles e a resposta continuam funcionais. A coreografia termina ao interagir, redimensionar ou solicitar movimento reduzido; mensagens concluídas não são reanimadas por mudanças de tema. O envio válido direciona o foco à pergunta recém-apresentada, sem forçar scroll sobre mensagens antigas. Sugestão e reinício continuam focalizando o campo. A cópia continua baseada nos dados originais, inclusive durante a animação.

`AssistantBubble` compartilha a superfície existente sem mudar sua composição. `AssistantProcessing` prepara espera indeterminada e espera prolongada por Props explícitas; `AssistantReply` recebe `processing` ou `success` com `CareerResponse` e mantém a superfície durante a transição GSAP. Esses dois componentes são demonstrados somente na [prévia isolada de processamento e acessibilidade](ui-ux/prototypes/portfolio-ai/conversation-a11y-refinement/README.md), fora das rotas e do fluxo demonstrativo principal. Não há prazo automático, streaming ou backend simulado. A revelação do fluxo principal usa palavras nos quatro títulos curtos e movimento discreto por blocos, com texto integral, interrupção e revert preservados.

## MCP Portfolio Server — Developer Console demonstrativo

A rota `/mcp-portfolio-server` apresenta Visão geral, Explorador de ferramentas, Playground, Histórico de execuções e Configurações. A composição usa catálogo pesquisável, formulário/JSON/JSON Schema e resultado formatado ou JSON. Os dez nomes vêm do briefing; todos os parâmetros, schemas e resultados são explicitamente ilustrativos. Conexão permanece não configurada. As prévias de conexão e descoberta não iniciam requisições nem representam sessões reais.

Os dados tipados ficam em `src/data/mcp-console-demo.ts`, o motor local e a validação em `src/lib/mcp-console-demo.ts`, os textos em `src/utils/mcp-console.pt-BR.json` e os componentes em `src/components/mcp-console/`. Cada ferramenta mantém seu rascunho textual. A conversão para formulário é bloqueada quando não preserva os valores; validação distingue sintaxe, tipos, campos, enumerações, limites e datas do exemplo. O histórico começa vazio e mantém até 20 ações em memória, sem persistir parâmetros no armazenamento local.

Resultados vazios válidos, erros da ferramenta, transporte, protocolo, timeout e resultado desconhecido têm apresentações distintas. Cópia usa os dados da execução, com confirmação real e seleção manual em caso de falha. A interface reutiliza integralmente o layout e as preferências compartilhadas. O escopo `mcp-console`, os tokens ciano e a preferência de movimento são preservados; GSAP faz apresentações locais discretas e interrompíveis. Home, Portfolio AI e componentes compartilhados não foram redesenhados. Consulte [decisões, requisitos, validações e pendências](ui-ux/prototypes/mcp-portfolio-server/developer-console/README.md).

## Isolamento dos protótipos

O [protótipo original de Portfolio AI](ui-ux/prototypes/portfolio-ai/stitch/career_assistant.html) é mantido no repositório como referência. Ele não é importado pela aplicação nem servido por uma rota ou por `public/`. A configuração do TypeScript exclui `ui-ux/prototypes/` da descoberta automática; o ESLint ignora esse diretório e o Tailwind CSS v4 usa `@source not` em `globals.css` para impedir a geração de utilitários a partir das exportações. Importações explícitas poderiam reintroduzir arquivos excluídos no TypeScript; mantenha a separação ao evoluir a aplicação.

Não há configuração dedicada de testes automatizados nem pipeline de CI/CD versionado no projeto. Futuras configurações devem preservar a análise de `src/`, excluir exportações da descoberta de código executável e publicar somente os artefatos da aplicação. Não adicionar os protótipos ao `.gitignore` nem copiar seu código ou dependências para produção automaticamente.

## Design Tokens e aparência

O Root Layout importa `globals.css`, que reúne o Tailwind CSS v4 e [design-tokens.css](src/styles/design-tokens.css). Home, navegação e rodapé usam a identidade neutra global. Os cards aplicam os escopos `portfolio-ai`, `mcp-console` e `knowledge-studio` por `data-module`, preservando as cores semânticas e os tokens compartilhados. Nenhuma cor absoluta é definida nos componentes.

Os estilos consomem cores, tipografia, espaçamentos, raios, bordas, sombras, foco e durações do Design System. Larguras de container e breakpoints utilizam os padrões já disponíveis no Tailwind, sem acrescentar escalas paralelas. Geist e Geist Mono são declaradas nos tokens com fallbacks. O carregamento local é aplicado nos wrappers do Portfolio AI e do Developer Console; as demais regiões e rotas mantêm os fallbacks anteriores.

O `ThemeToggle` compartilhado usa um único switch Claro/Escuro, com nome acessível estável, `aria-checked`, SVG e timeline GSAP reversível. O sistema operacional determina somente o tema inicial sem escolha manual; o valor antigo `system` continua compatível, sem opção correspondente na interface. Preferências manuais persistem em `localStorage` e sincronizam entre abas. Um script estático no `head` resolve `data-theme` antes da pintura; o controle usa `useSyncExternalStore`, sem Theme Provider. Armazenamento bloqueado mantém a escolha no documento atual. Os tokens respeitam `prefers-reduced-motion`. O núcleo GSAP é compartilhado pelo switch e pela Home; os efeitos específicos da conversa e SplitText continuam isolados no AI. O indicador desktop usa a Web Animations API para compartilhar o relógio da transição nativa entre páginas.

A partir de `xl`, `DesktopNavigation` desloca um indicador entre links reais, sincronizado com a navegação. `RouteTransition` usa a integração nativa React/Next.js: os snapshots antigo e novo deslizam juntos pela largura medida do conteúdo, com duração de 600 ms e a mesma curva e instante inicial do indicador. Destinos à direita movem ambos para a direita; destinos à esquerda movem ambos para a esquerda. Header, navegação, switch e fundo permanecem fora desse participante. A Home mantém o stagger dos cards durante a chegada, sem uma segunda entrada vertical. Histórico e fallback preservam a navegação nativa. Consulte o [diagnóstico, evidências e validações das transições direcionais](ui-ux/prototypes/portfolio-platform/directional-page-transitions/README.md).

Em telas menores, `ResponsiveNavigation` preserva o hamburger, a expansão reversível, nomes acessíveis, `aria-expanded`, `aria-controls`, foco e links inertes quando fechado. O painel continua ancorado abaixo dos controles, com rolagem limitada; fecha por Escape, clique externo, saída do foco e seleção de rota. Seu chunk de efeitos permanece sob demanda. A descrição contextual do header aparece somente no desktop. Consulte o [relatório histórico do menu responsivo](ui-ux/prototypes/portfolio-platform/responsive-menu-refinement/README.md) e a [consolidação visual anterior](ui-ux/prototypes/portfolio-platform/final-experience-refinement/README.md). Links e switch preservam foco visível e alvos dos tokens. Os metadados declaram um favicon SVG vazio; a automação das transições ainda registrou uma busca incidental por `favicon.ico`, documentada no relatório.

## Engenharia de integração — Fase 0

A [arquitetura BFF e o inventário dos contratos Java/Quarkus](docs/integration/README.md) registram a análise das referências `dev`/`pos-ia`, a política pública/administrativa proposta, bloqueadores e roadmap com critérios de aceite. As [instruções permanentes de engenharia](docs/instructions/README.md) são referenciadas pelo `AGENTS.md`. Esta fase é documental: as interfaces e demonstrações permanecem sem integração de negócio.

## Validação

```sh
yarn tsc --noEmit
yarn eslint .
yarn build
git diff --check
git status --short
```

Valide também as quatro rotas, os links dos cards, a navegação compartilhada, o retorno ao início e o acesso por teclado. Consulte os erros de runtime no Next.js DevTools com o servidor de desenvolvimento ativo.
