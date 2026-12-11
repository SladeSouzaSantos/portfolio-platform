# Consolidação visual e de movimento

Implementação de 11/12/2026, branch `dev`. O workspace estava limpo ao iniciar. Foram preservados App Router, URLs, dados e lógica demonstrativa, compositor, balões, animações de mensagens, hamburger, renderer ambiental, fallbacks e pausa. Nenhuma dependência, backend ou interface funcional de MCP/Knowledge foi adicionada.

## Referências e direção

As nove referências foram abertas e inspecionadas no Chrome DevTools antes da implementação. A tentativa complementar por Playwright teve acesso externo bloqueado; [reference-inspection.json](reference-inspection.json) registra essa limitação, não a ausência de inspeção pelo Chrome. O Playwright foi usado normalmente em localhost.

| Referência | Observação e adaptação |
|---|---|
| [Interactive Light & Dark Mode Toggle](https://www.rive.app/marketplace/24681-46129-interactive-light-and-dark-mode-toggle/) | Preview com controle arredondado e acionador destacado; adaptado para somente dois estados, conforme o pedido |
| [Mode Switch](https://www.rive.app/marketplace/10912-20877-mode-switch/) | Sol/lua e continuidade dentro de uma superfície horizontal; símbolos e geometria foram desenhados localmente |
| [Nav Bar](https://www.rive.app/marketplace/5907-11482-nav-bar/) | Seleção contínua dentro do trilho; aproveitada a relação espacial entre acionador e indicador |
| [Menu Animation](https://www.rive.app/marketplace/5224-10453-menu-animation/) | Destaque compacto em uma navegação por itens; a aplicação mantém nomes e links existentes |
| [Home Menu UI](https://www.rive.app/marketplace/19898-37951-home-menu-ui/) | Indicador compartilhado e superfície arredondada; a navegação continua sendo um landmark, sem semântica artificial de tabs |
| [Remix](https://www.rive.app/marketplace/24214-45240-remix/) | Direção principal: continuidade da seleção dentro de um trilho. Preview inspecionado e acionado; sem copiar glow, cores, assets ou exagerar deformação |
| [Design With Swagger Cards](https://www.awwwards.com/inspiration/design-with-swagger-cards-black-design) | Cards com profundidade e fundo discretamente aparente; a composição e tipografia originais não foram reproduzidas |
| [Design With Black](https://designwithblack.com/) | Inspeção do site renderizado e sua materialidade; mantida a organização dos três produtos do Portfolio Platform |
| [Pricing Animation](https://www.awwwards.com/inspiration/pricing-animation-neutomni) | Preview da apresentação em sequência; adaptado para stagger curto, sem atraso funcional |

Os previews Rive renderizaram apesar de respostas 401/403 de serviços auxiliares e avisos de View Model. Não foram baixados arquivos `.riv`, instalado runtime, extraído código ou assumidos valores de duração/easing dos originais. A animação implementada é original e usa os tokens do projeto.

Skills consultadas/reutilizadas: Taste Skill (`design-taste-frontend-v1`), `emil-design-eng`, `transitions-dev` e `transitions-polish`; referências de toggle, indicador deslizante e entradas foram adaptadas sem importar seus tokens. A direção é sóbria, com movimento curto, sem bounce, tilt ou efeitos neon.

Context7 e os guias instalados confirmaram a integração atual de React 19.3.1/Next.js 16.5.1. O Context7 não possui índice exato dessas versões; a documentação instalada confirmou `ViewTransition` e `Link.transitionTypes`. Não foi adicionado um flag experimental antigo ao `next.config.ts`.

## Diagnóstico e correções

| Antes | Depois | Motivo |
|---|---|---|
| Seletor com Claro/Escuro/Sistema | Switch único sol/lua | Simplifica a interface conforme o novo requisito |
| Opção automática acompanhava alterações do sistema | Sistema somente na inicialização; escolha manual persistida | Mantém a intenção explícita após o primeiro clique |
| Cada link apresentava um destaque independente | Indicador desktop compartilhado | Comunica continuidade entre destinos reais |
| Medições repetidas podiam concluir a animação do indicador | Geometria memorizada e início após a captura nativa | Evita que ResizeObserver ou o tempo de captura consumam a timeline |
| Cancelar uma apresentação de tema podia descartar uma escolha pendente | Commit funcional independente do cancelamento visual | Preserva a preferência ao alternar tema e navegar imediatamente |
| Cards opacos | Transparência controlada e fallback sólido | Integra o ambiente sem comprometer a leitura |
| Área do chat delimitada apenas pelos elementos internos | Superfície externa em tom de fundo | Identifica o chat e destaca os balões opacos |

Os dois problemas de sincronização foram observados durante a validação desta implementação. Não são apresentados como defeitos dos protótipos de referência.

## Switch e comportamento do tema

`ThemeToggle` usa um botão nativo com `role="switch"`, nome estável “Tema escuro” e `aria-checked` correspondente ao tema resolvido. Enter, Espaço, foco visível e alvo mínimo permanecem disponíveis. O SVG decorativo é oculto das tecnologias assistivas.

Uma timeline GSAP pausada representa os extremos claro/escuro. O acionador percorre o trilho; uma máscara transforma o disco solar em crescente, os raios giram/desaparecem, nuvens cedem espaço e estrelas entram discretamente. A timeline pode reverter durante o movimento e é revertida/liberada pelo `useGSAP`/`matchMedia`. Não há animação inicial desnecessária. O CSS também representa corretamente cada estado antes de carregar os efeitos.

O relógio interno da timeline é normalizado; a duração visual vem do token por `timeScale`. Assim, um token de movimento reduzido igual a zero permite buscar os dois extremos imediatamente, sem deixar o acionador no estado anterior. A validação mede a posição real do SVG nos dois temas, além de `aria-checked`.

O valor antigo `system` permanece aceito pela camada de compatibilidade, mas não aparece na interface. Sem uma escolha light/dark armazenada, o sistema define o tema na primeira pintura. Alterações posteriores do sistema não mudam o tema daquela visita. Um clique armazena light/dark; as visitas seguintes e outras abas respeitam essa escolha. Os listeners temporários do head continuam cobrindo o intervalo anterior à hidratação. Armazenamento bloqueado mantém o funcionamento no documento.

Cliques rápidos consideram a última intenção, mesmo antes de a captura global concluir. A revelação circular global foi preservada; interromper sua apresentação confirma a escolha pendente quando pertinente. Um evento de storage, por sua vez, descarta uma apresentação antiga e aplica a preferência recebida, sem sobrescrevê-la com um commit obsoleto.

## Navegação e páginas

`DesktopNavigation` compartilha o `Navigation` existente apenas na apresentação desktop. Os anchors continuam sendo `Link` do Next.js, com `aria-current="page"`. Uma superfície decorativa se desloca entre retângulos medidos, sem transformar o texto. O peso dos rótulos é constante, evitando variação de largura durante a seleção. O indicador usa contraste de texto estável mesmo enquanto passa sob outro item.

O movimento começa em RAF após a captura nativa. Medições idênticas não matam uma tween em andamento. Resize real, fontes, redução de movimento e unmount são tratados com observadores, listeners abortáveis e cleanup GSAP.

`RouteTransition` usa `<ViewTransition>` em torno do conteúdo do main. `transitionTypes` dos links indica a ordem relativa dos produtos. A navegação efetiva aciona a apresentação: nenhum `preventDefault`, `router.push` manual, timeout de navegação, conteúdo duplicado, loader fictício ou rota adicional foi introduzido.

A chegada dura 360ms, com deslocamento horizontal de 8px quando há direção explícita e opacidade inicial alta. O snapshot antigo do conteúdo não é sobreposto aos textos novos. Header e navegação permanecem âncoras espaciais; o ambiente mantém seu canvas e relógio. O overlay não captura o ponteiro. Links modificados, URLs, histórico, abertura em novas abas e navegação rápida continuam nativos.

Sem a API, a troca de rota permanece funcional. Voltar/Avançar do histórico não recebem a animação nativa de React/Next.js, preservando o comportamento de restauração do framework; não foi criada uma simulação para contornar essa decisão. O hamburger e sua timeline anterior não foram modificados.

## Home, cards e chat

`HomeEntrance` usa uma timeline local para textos introdutórios e três cards, com stagger de 55ms e deslocamento máximo de 16px. A opacidade inicial alta preserva visibilidade. Em uma montagem nova após navegação, a coreografia espera o snapshot da página terminar, usa deslocamento menor e não escurece novamente o conteúdo. Uma Home preservada pelo cache do App Router não é reanimada indiscriminadamente. Alterações de tema não reiniciam a apresentação; foco, teclado, ponteiro, resize ou movimento reduzido a concluem.

Os cards mantêm conteúdo, ordem, destinos, identidades modulares e organização responsiva. Com suporte a backdrop-filter, usam superfície de 88% e blur de 8px; o hover desloca somente 4px, com sombra e borda dos tokens. O link mantém fundo sólido contrastante e seta com microdeslocamento. Sem suporte, a superfície é opaca. Não há inclinação 3D ou transparência global indiscriminada.

O contorno do chat inclui cabeçalho, nova conversa, mensagens e composer. Sua superfície usa o token de fundo com 94% de opacidade e os raios/espaçamentos existentes. Balões e controles conservam suas superfícies opacas. A alteração em `DemoConversationFlow` é apenas estrutural/visual na classe do container; envio, estado, dados, foco e callbacks permanecem iguais.

## Tokens e arquitetura

Novos aliases/parâmetros, sem alterar a paleta:

- `--ds-switch-width`, `--ds-switch-duration`, `--ds-switch-track`, `--ds-switch-thumb`, `--ds-switch-glyph`, `--ds-switch-cloud`;
- `--ds-nav-duration`, `--ds-route-duration`;
- `--ds-glass-opacity`, `--ds-chat-opacity`, `--ds-glass-blur`.

Durações, easing, espaçamentos, foco, bordas, raios e sombras derivam dos tokens existentes. Cores do switch usam os papéis existentes; branco/preto na máscara SVG representam somente alpha, sem nova paleta visual. Coordenadas dos desenhos são geometria do SVG.

Criados: `DesktopNavigation.tsx`, `RouteTransition.tsx` e `HomeEntrance.tsx`. Modificados: Root Layout e Home, Navigation/NavigationLink/Sidebar, ThemeToggle, PlatformIntro/ModuleCard, classe externa do fluxo de conversa, camada de tema, CSS global, tokens, catálogo e índices. Os arquivos protegidos constam em [scope-integrity.json](scope-integrity.json).

O núcleo GSAP passa a integrar os controles compartilhados, reutilizando a dependência instalada. SplitText e os efeitos específicos da conversa continuam isolados. Os efeitos novos não adicionam animação contínua por frame; o único fundo contínuo continua sendo o renderer anterior, com pausa e intensidades preservadas. Não se declara ganho de FPS, CPU/GPU ou bundle sem comparação medida.

## Validações e evidências

[validation-results.json](validation-results.json) registra verificações funcionais, acessibilidade, contraste e a matriz de quatro rotas × dois temas × três larguras (390/768/1440px), além de 320px com texto a 200%. Foram usados Playwright e Chrome DevTools. Os vídeos e screenshots deste diretório registram a aplicação real.

O roteiro também exercita persistência, preferência antiga, ausência de acompanhamento posterior do sistema, sincronização entre abas, cliques rápidos, histórico, Ctrl+clique, seleção, cópia real, envio, nova conversa, estado do chat, movimento reduzido, pausa, scroll e fallbacks. A inspeção de backdrop remove temporariamente a regra condicional no navegador de teste para verificar a superfície opaca; não altera o código do projeto.

Resultado consolidado: **41 verificações aprovadas**, **24 cenários responsivos** e **18 pares de contraste**. O roteiro funcional concluiu 40 verificações; uma verificação adicional de metadados cobriu o favicon nas quatro rotas e a abertura por Ctrl+clique. O Chrome solicitava `/favicon.ico` mesmo com a URI vazia anterior; ela foi substituída por um SVG transparente válido. [metadata-results.json](metadata-results.json) registra quatro rotas e abertura de aba sem erros; o diagnóstico anterior fica preservado como histórico, separado dos erros finais. As evidências funcionais anteriores permanecem válidas, pois essa correção não altera a interface renderizada.

[motion-results.json](motion-results.json) amostra posições intermediárias reais do indicador, a transição nomeada da página, entrada escalonada de uma Home recém-montada e commit de tema seguido imediatamente de navegação. [navigation-theme-motion.webm](navigation-theme-motion.webm) é a gravação curta dessa sequência. [experience-motion.webm](experience-motion.webm) registra o roteiro amplo; [final-checks.webm](final-checks.webm) registra verificações adicionais. Evidências históricas dos diretórios anteriores foram preservadas.

Capturas principais: [Home clara](final-home-1440-light.png), [Home escura](final-home-1440-dark.png), [chat inicial](final-chat-empty-1440-light.png), [resposta mobile clara](chat-response-390-light.png), [resposta mobile escura](chat-response-390-dark.png), [texto ampliado](chat-320-text-200.png) e [fallback de superfície](glass-fallback.png).

O fundo preservou a cobertura fixa do viewport em scroll. Não foi identificada emenda horizontal no conteúdo real. As divisões opacas de Header/Footer são superfícies intencionais; não foi alterado o shader para mascará-las.

## Limites e revisão

Testes automatizados não certificam WCAG integral. Permanecem para homologação leitores de tela, Safari/Firefox, dispositivos físicos e performance detalhada em hardware diverso. O contraste validado cobre os pares e composições registrados, não todos os frames de todas as animações. A aprovação visual final permanece com o usuário.

`yarn tsc --noEmit` e `yarn build` foram aprovados; as quatro rotas de produto continuam estáticas. `yarn eslint .` apresentou zero erros e quatro avisos preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`. `git diff --check`, `git diff --stat` e `git status --short` foram conferidos. Next.js DevTools retornou listas vazias de erros de configuração/runtime; a consulta final ao console do Chrome não apresentou erros/avisos. A amostragem de movimento registrou seis posições distintas do indicador, transição de página e entrada da Home, sem erros de execução.

Não houve commit, merge ou push. Sugestão: `feat(ui): consolida navegação animada e experiência visual da plataforma`.
