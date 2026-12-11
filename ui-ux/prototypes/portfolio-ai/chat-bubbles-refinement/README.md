# Portfolio AI — balões e topo responsivo

Refinamento pontual realizado em 11/12/2026, na branch `dev`, sobre o workspace com o refinamento anterior de motion já implementado e ainda sem commit. O diagnóstico recuperou o fluxo demonstrativo, GSAP, cópia e tematização existentes. O trabalho pendente deste pedido era a apresentação dos balões e a organização do topo; esses ajustes e suas validações foram concluídos. Nenhuma alteração anterior válida foi descartada.

## Diagnóstico e decisões

A resposta não tinha uma superfície própria: seus blocos editoriais ficavam dentro de um card que também envolvia cabeçalho, pergunta e composer. No mobile, a navegação expandida, o texto contextual da marca e os três rótulos de tema disputavam espaço. O topo consumia aproximadamente 350px na largura de 390px; agora consome 131px com fonte padrão.

O pedido atual autoriza evoluir a composição dos frames históricos, preservados em `../figma/`. Esta etapa não altera o arquivo Figma e não declara reprodução pixel a pixel desses frames. Foram reaproveitados os briefings, prompts 07/09/10, especificações e Skills consultados no refinamento anterior (`design-taste-frontend-v1`, `emil-design-eng`, `transitions-dev` e `transitions-polish`). Context7 confirmou o uso de referências DOM e foco em handlers React.

## Implementação

- A conversa usa `ol`/`li`, com um `article` identificado por autor para cada mensagem. A pergunta tem fundo de marca, alinhamento à direita e largura limitada; a resposta usa uma única superfície neutra à esquerda. Ambos usam raios assimétricos existentes.
- O card externo foi retirado. O cabeçalho do chat tem divisória e mantém “Nova conversa” à direita; o composer tem superfície própria. Títulos, parágrafos, listas e aviso ilustrativo permanecem íntegros dentro do balão do assistente.
- A cópia fica no cabeçalho da resposta. No mobile, o botão é compacto e seu texto continua como nome acessível. A serialização continua independente do DOM animado.
- Em telas menores que `xl`, `ResponsiveNavigation` apresenta os mesmos links por composição de `Navigation` em um `details` nativo. Enter/Espaço operam o disclosure; Tab percorre os links; Escape fecha e devolve foco ao `summary`. Sair com o foco ou ativar um link também fecha. Cliques modificados preservam o comportamento de abrir em outra aba.
- A descrição “Carreira · Ferramentas · Conhecimento” e os rótulos visuais dos temas ficam expandidos a partir de `xl`. No mobile/tablet, os três ícones mantêm nomes acessíveis, estado pressionado e alvos de pelo menos `--ds-target-min`. O menu e os links também funcionam sem JavaScript.

### Arquivos desta etapa

| Arquivo | Mudança |
|---|---|
| `src/components/ResponsiveNavigation.tsx` | Criado: disclosure compartilhado com foco e teclado |
| `src/components/Header.tsx` | Topo compacto e descrição contextual por breakpoint |
| `src/components/Sidebar.tsx` | Composição das versões expandida e compacta da navegação |
| `src/components/ThemeToggle.tsx` | Apresentação compacta, nomes acessíveis e rótulos no desktop |
| `src/components/portfolio-ai/Conversation.tsx` | Lista semântica de mensagens |
| `src/components/portfolio-ai/UserMessage.tsx` | Largura, alinhamento e padding do balão enviado |
| `src/components/portfolio-ai/AssistantMessage.tsx` | Balão rico único e cabeçalho com cópia |
| `src/components/portfolio-ai/DemoConversationFlow.tsx` | Remoção do card externo e organização do cabeçalho |
| `src/components/portfolio-ai/CopyResponseButton.tsx` | Botão compacto e rótulo acessível no mobile |
| `src/components/portfolio-ai/MessageComposer.tsx` | Superfícies distintas para composer e campo |
| `src/components/portfolio-ai/CareerMotionEffects.tsx` | Entrada e limpeza do novo balão do assistente |
| `src/utils/pt-BR.json` | Rótulo compartilhado “Menu” |
| `README.md` e `../figma/motion-specifications.md` | Documentação da composição atual e sua evolução |
| Este diretório | Relatório, resultados JSON e capturas antes/depois |

Não houve remoções de arquivos. Os demais arquivos modificados que aparecem no Git já pertenciam ao trabalho anterior. [scope-integrity.json](scope-integrity.json) confirma que dados demonstrativos, mecanismo de tema, Design Tokens, `package.json` e `yarn.lock` mantêm os hashes do início desta etapa. Nenhuma dependência foi instalada.

## Motion e Design System

A entrada do usuário mantém deslocamento e escala sutis. A resposta agora desloca o balão inteiro; seus blocos internos recebem apenas opacidade escalonada, evitando deslocamentos somados. A revelação curta do título, o feedback de cópia e as microinterações existentes foram preservados. O menu abre imediatamente, sem outra coreografia.

Continuam em uso GSAP, `useGSAP`, `matchMedia`, SplitText e CustomEase, com escopo local, conclusão ao interagir e cleanup. As propriedades temporárias do novo balão são limpas no final. Foram reutilizados `--ds-motion-message-duration`, `--ds-motion-message-distance`, `--ds-motion-message-scale`, `--ds-motion-stagger`, `--ds-motion-text-duration`, `--ds-motion-enter-ease` e os tokens existentes das microinterações. Nenhum token foi criado ou alterado nesta etapa. Cores, tipografia, espaçamentos, raios, bordas, sombras e foco usam o Design System.

## Validações

[validation-results.json](validation-results.json) registra as verificações executadas com Playwright já disponível no ambiente, em Chrome headless, sem instalação de ferramentas.

| Verificação | Resultado |
|---|---|
| Funcionalidade e acessibilidade operacional | 25/25: menu, teclado, foco, semântica, validações locais, temas, seleção, cópia e motion |
| Cópia durante a animação | Acionada com estado `running`; 1.237 caracteres iguais ao conteúdo original |
| Cópia após a animação | Clipboard real com conteúdo integral; CRLF do Windows normalizado apenas na comparação |
| Seleção | Conteúdo completo selecionável durante a entrada; arraste real do mouse após a entrada |
| Temas | Claro/escuro, preferência do sistema, reload e preservação de conversa/rascunho ao alternar |
| Movimento reduzido | Conteúdo opaco, sem transforms residuais ou palavras fragmentadas |
| Cleanup | Listeners ativos nos ciclos: `5 → 10 → 5 → 10 → 5 → 10 → 5 → 0`; zero ao sair da rota |
| Responsividade | 48/48: 320, 390, 768, 1024, 1280 e 1440px × dois temas × dois estados × texto 100%/200%; sem transbordamento horizontal e com controles dimensionados |
| Regressão das rotas | 16/16: quatro rotas × dois temas × mobile/desktop, com um `main`, título, navegação ativa e ausência de overflow |
| Progressive enhancement do menu | Disclosure e navegação entre rotas operados com JavaScript desativado |
| Chrome DevTools MCP | DOM, nomes e estados do tema conferidos; console sem erros ou avisos |
| Next.js DevTools MCP | `get_errors`: `configErrors: []`, `sessionErrors: []` |
| Console da automação | Nenhum erro, inclusive de hidratação |
| `yarn tsc --noEmit` | Aprovado |
| `yarn eslint .` | Zero erros; quatro avisos preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` |
| `yarn build` | Aprovado; quatro rotas de produto geradas estaticamente |
| `git diff --check`, `git diff --stat`, `git status --short` | Conferidos no encerramento; sem erros de whitespace |

A primeira medição de alvos identificou incorretamente o skip link recolhido como controle visível. O predicado foi corrigido para respeitar visibilidade nativa e conteúdo `sr-only`, e a matriz foi refeita. O skip link foi testado separadamente ao receber foco: fica visível e conduz ao `main`. Isso não exigiu alteração no código da interface.

### Evidências visuais

Antes: [topo mobile](before-mobile.png) e [conversa desktop](before-conversation.png).

| Tela | Claro: inicial / resposta | Escuro: inicial / resposta |
|---|---|---|
| Mobile, 390px | [Inicial](after-mobile-light-empty.png) / [Resposta](after-mobile-light-success.png) | [Inicial](after-mobile-dark-empty.png) / [Resposta](after-mobile-dark-success.png) |
| Tablet, 768px | [Inicial](after-tablet-light-empty.png) / [Resposta](after-tablet-light-success.png) | [Inicial](after-tablet-dark-empty.png) / [Resposta](after-tablet-dark-success.png) |
| Desktop, 1440px | [Inicial](after-desktop-light-empty.png) / [Resposta](after-desktop-light-success.png) | [Inicial](after-desktop-dark-empty.png) / [Resposta](after-desktop-dark-success.png) |

[Menu compacto aberto](after-mobile-dark-menu.png). As capturas ocultam apenas o indicador de desenvolvimento do Next.js.

## Limitações e pendências

Pendente a homologação visual pelo usuário. Não foram realizados testes manuais com leitores de tela, dispositivos físicos ou Safari/Firefox; as verificações não constituem certificação WCAG. Texto a 200% foi emulado pela fonte da raiz, sem alegar teste manual de zoom. Não foram repetidas medições de FPS, long tasks ou bundle do relatório anterior; elas permanecem históricas. Tokens de contraste foram preservados, sem nova auditoria completa de contraste.

Dados demonstrativos, regras de envio, serialização, mecanismo de tema e funcionalidades dos outros módulos permanecem preservados. Não houve backend, streaming real, autenticação, commit, merge ou push.

Sugestão de Conventional Commit: `fix(portfolio-ai): refina balões de conversa e simplifica topo responsivo`.
