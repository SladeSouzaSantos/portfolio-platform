# Menu responsivo compartilhado — refinamento

Implementado em 11/12/2026 na branch `dev`, sobre o estado efetivo do workspace. O refinamento substitui somente a navegação responsiva anterior; a conversa do Portfolio AI, o ThemeToggle e a navegação desktop foram preservados.

## Diagnóstico e referência

O disclosure anterior usava `summary`, texto “Menu” e indicador triangular nativo. Sua abertura era imediata e a superfície aparecia sem continuidade visual com o acionador.

A [referência Filter do Transitions.dev](https://transitions.dev/studio.html?id=c5e2RsHyTnv) foi acessada, inspecionada e operada com Chrome DevTools. O componente publicado tem título interno “Filter Morph”. A superfície cresce do botão Filter no canto superior direito, com expansão de dimensões e raio; o botão desaparece e os grupos internos aparecem em sequência. A contração ocorre por ação de conclusão, Escape ou clique externo. Não há hamburger nem botão de abertura reversível no mesmo local; esses comportamentos são adaptações solicitadas para navegação.

O CSS consultado registra expansão de 440ms, contração de 300ms, conteúdo com atraso de 110ms e grupos com 240ms de duração, atraso inicial de 130ms e stagger de 30ms. A superfície usa `cubic-bezier(0.32,0.72,0,1)` e o conteúdo `cubic-bezier(0.23,1,0.32,1)`. Transições CSS de dimensões permitem inverter o sentido antes da conclusão.

O acesso direto externo por Playwright retornou `ERR_NETWORK_ACCESS_DENIED`. Para complementar a observação original no Chrome DevTools, Playwright executou uma reprodução isolada do HTML público obtido pela própria página, sem o link de fonte externa. A fonte completa não foi incorporada ao repositório nem à aplicação. Os frames locais foram esparsos sob carga; os tempos acima vêm do CSS inspecionado, sem alegação de medição precisa por esses frames. Veja [observações](reference-observations.json), [fechado](reference-filter-closed.png) e [aberto](reference-filter-open.png).

## Adaptação e Skills

Foram consultadas `design-taste-frontend-v1`, `emil-design-eng`, `transitions-dev` e `transitions-polish`, inclusive `05-menu-dropdown.md`, `09-icon-swap.md` e `20-plus-menu-morph.md`. Foram aproveitados origem ligada ao acionador, superfície contínua, escala restrita ao fundo, feedback imediato, reversibilidade, stagger contido e fechamento mais rápido. Os tokens, bibliotecas e estilos externos das Skills não foram importados. As restrições do projeto prevalecem sobre as sugestões de paleta, novas dependências e animações contínuas dessas referências.

A versão implementada usa origem à esquerda e painel ancorado abaixo da linha completa de controles. Essa ancoragem evita cobrir o ThemeToggle quando os controles quebram de linha com texto ampliado. O painel permanece fora do fluxo, com rolagem interna limitada à altura disponível, sem deslocar a conversa. A distância até o acionador e a proporção inicial da superfície são calculadas a partir da geometria real dos elementos. O texto não recebe escala.

## Componentes e arquivos

| Arquivo | Situação e responsabilidade |
|---|---|
| `src/components/ResponsiveNavigation.tsx` | Modificado: botão, estado, foco, teclado, dismiss, painel inerte, medição de espaço e carregamento progressivo |
| `src/components/MenuIcon.tsx` | Criado: SVG local de três linhas, com `currentColor` e trajetórias compatíveis para hamburger/fechamento |
| `src/components/ResponsiveNavigationMotion.tsx` | Criado: timeline, morfologia da superfície, SVG, stagger, reversão e cleanup |
| `src/utils/pt-BR.json` | Modificado: nomes acessíveis “Abrir navegação principal” e “Fechar navegação principal” |
| `README.md` | Modificado: arquitetura, comportamento atual e link para este registro |
| `ui-ux/prototypes/README.md` | Modificado: índice das evidências compartilhadas |
| Este diretório | Criado: relatório, capturas, gravação e resultados JSON |

`Navigation` e `NavigationLink` continuam fornecendo os quatro links e `aria-current="page"`. A navegação mantém HTML convencional, sem `role="menu"`. O painel fechado usa `inert`, `aria-hidden` e visibilidade oculta. Tab e Shift+Tab seguem a ordem nativa; sair do grupo fecha o painel. Escape e seleção de rota restauram foco quando apropriado, sem prender o usuário. Ao passar ao desktop com foco no menu, o foco segue para o link ativo da navegação expandida.

## Motion e tokens

GSAP Timeline coordena a superfície e os três traços SVG. `play()` e `reverse()` usam a mesma timeline e preservam o progresso em cliques repetidos; `timeScale()` torna o fechamento mais rápido. `useGSAP`, escopo local, `matchMedia` e callbacks registrados no próprio contexto da media query garantem o ciclo de vida. Listeners usam `AbortController`; o `ResizeObserver` é desconectado no cleanup.

| Token existente | Aplicação |
|---|---|
| `--ds-duration-slow` — 200ms | Expansão da superfície e transformação do ícone |
| `--ds-duration-normal` — 160ms | Contração, pelo fator de reprodução da timeline |
| `--ds-duration-fast` — 120ms | Entrada de cada link e feedback de pressão existente |
| `--ds-motion-stagger` — 55ms | Limite de stagger; com quatro links, o intervalo é limitado a aproximadamente 26,7ms para concluir a abertura em 200ms |
| `--ds-motion-enter-ease` | CustomEase derivada da curva existente para superfície, ícone e links |
| `--ds-space-sm` | Deslocamento de entrada dos links e intervalo entre controles e painel |
| `--ds-motion-press-scale` | Feedback de pressão já compartilhado |

Raios, sombras, cores, bordas, tipografia e tamanhos de interação usam os tokens existentes. Coordenadas de desenho do SVG são geometria intrínseca do ícone; dimensões e offsets medidos do DOM não são novos tokens visuais. Não houve criação ou alteração de tokens globais.

O parser aceita durações em `ms` ou `s`, pois o CSS compilado pode normalizar unidades. A geometria usa dimensões de layout, evitando que a escala temporária de pressão recrie a timeline e interrompa a reversão. O contexto de callbacks de `matchMedia` foi corrigido durante a validação para evitar referência cíclica com o contexto externo.

Movimento reduzido e ações de teclado são imediatos. Focar um link conclui a apresentação, garantindo visibilidade do alvo. Se a biblioteca estiver indisponível, abrir, fechar, navegar e atualizar o ícone continuam funcionando. O controle com botão exige hidratação JavaScript; a dispensa de GSAP não equivale a operação sem JavaScript.

## Validações

[validation-results.json](validation-results.json) reúne 31 verificações funcionais, 36 cenários de responsividade e cinco navegações cobrindo os quatro destinos. As verificações foram executadas com o Playwright já disponível no ambiente, sem instalação.

| Verificação | Resultado |
|---|---|
| Motion renderizado | Expansão, opacidade escalonada, contração e reversão em andamento confirmadas por amostras de frames |
| Cliques repetidos | Dez cliques rápidos e cliques reais com pressão preservam estado e geometria |
| Teclado | Enter, Espaço, Tab, Escape, foco visível, saída sem armadilha e ausência de links fechados na ordem de foco |
| Navegação | Quatro destinos preservados; seleção fecha o painel e atualiza `aria-current` |
| Temas | Claro, escuro, sistema e persistência no reload; ThemeToggle preservado |
| Movimento reduzido | Abertura/fechamento imediatos, sem escala ou deslocamento |
| Responsividade | 320, 390, 768, 1024 e 1440px, dois temas e texto 100%/200%; 36/36 aprovados, incluindo desktop sem menu responsivo acessível |
| Texto ampliado | Sem sobrepor controles de tema; rolagem permite focalizar e visualizar o último destino |
| Conversa | Mensagens e rascunho preservados ao usar menu/tema; cópia integral de 1.237 caracteres e seleção mantidas |
| Progressive enhancement | Falha simulada no chunk real de animação preserva botão, ícone e links |
| Desktop | Quatro links expandidos; implementação de motion não solicitada na entrada. O pequeno stub do loader dinâmico integra a página, sem ser a implementação GSAP |
| Listeners | Clique externo/Escape: `0 → 2 → 0 → 2 → 0 → 2 → 0 → 2 → 0`, sem acúmulo |
| ResizeObserver | Uma instância ativa após o ciclo de Strict Mode |
| Runtime | Console final sem erros; árvore acessível conferida no Chrome DevTools; Next.js DevTools sem erros de configuração ou sessão |
| Tipagem | `yarn tsc --noEmit` aprovado |
| Lint | `yarn eslint .`: zero erros e quatro avisos preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` |
| Build | `yarn build` aprovado; quatro rotas de produto estáticas |
| Git | `git diff --check`, `git diff --stat` e `git status --short` conferidos no encerramento |

O teste de falha foi ajustado para bloquear a implementação, não o stub de importação do Turbopack necessário à hidratação. Os contadores de cleanup acima correspondem aos listeners documentais de dismiss; não constituem uma medição integral de memória. As cores do Design System foram preservadas, sem nova auditoria completa de contraste.

[scope-integrity.json](scope-integrity.json) confirma hashes inalterados de 20 arquivos protegidos, incluindo todos os componentes de conversa, Header, Sidebar, navegação desktop, ThemeToggle, tema, tokens, `package.json` e `yarn.lock`. Não houve dependências novas, refatoração de conversa ou mudança nas rotas.

## Evidências

Antes: [fechado](before-mobile-closed.png) e [aberto](before-mobile-open.png).

| Largura | Claro | Escuro |
|---|---|---|
| 320px | [Fechado](after-320-light-closed.png) / [Aberto](after-320-light-open.png) | [Fechado](after-320-dark-closed.png) / [Aberto](after-320-dark-open.png) |
| 390px | [Fechado](after-390-light-closed.png) / [Aberto](after-390-light-open.png) | [Fechado](after-390-dark-closed.png) / [Aberto](after-390-dark-open.png) |
| 768px | [Fechado](after-768-light-closed.png) / [Aberto](after-768-light-open.png) | [Fechado](after-768-dark-closed.png) / [Aberto](after-768-dark-open.png) |
| 1024px | [Fechado](after-1024-light-closed.png) / [Aberto](after-1024-light-open.png) | [Fechado](after-1024-dark-closed.png) / [Aberto](after-1024-dark-open.png) |
| 1440px | [Desktop](after-1440-light-desktop.png) | [Desktop](after-1440-dark-desktop.png) |

[Texto a 200%](after-390-dark-open-text-200.png) e [gravação de abertura/fechamento](responsive-menu-motion.webm). As capturas e a gravação ocultam apenas o indicador de desenvolvimento do Next.js. A gravação é de desenvolvimento, não uma medição de performance em produção.

## Limitações e pendências

Pendente a homologação visual pelo usuário. Não foram realizados testes manuais com leitores de tela, Safari/Firefox ou dispositivos físicos; não há alegação de certificação WCAG. A ampliação de texto foi emulada pela fonte da raiz. Não foram medidos FPS ou consumo integral de memória em produção. A referência observada foi adaptada às finalidades e aos tokens da plataforma, sem alegação de reprodução idêntica de sua animação.

Não houve integração com backends, autenticação, commit, merge ou push.

Sugestão de Conventional Commit: `feat(navigation): refina menu responsivo com animação reversível`.
