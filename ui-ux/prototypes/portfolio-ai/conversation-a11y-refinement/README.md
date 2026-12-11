# Portfolio AI — acessibilidade, cópia e processamento

Refinamento pontual de 11/12/2026, na branch `dev`. Foram preservados composição, balões, menu responsivo, ThemeToggle, dados e fluxo demonstrativo. O processamento e sua transformação em resposta são demonstrados exclusivamente neste diretório, sem nova rota pública.

## Implementação

`CopyResponseButton` agora é somente um ícone em todas as larguras. O alvo usa `--ds-target-min`; os quatro estados ocupam a mesma área. A espera mostra um indicador, o sucesso desenha uma confirmação após `writeText` resolver, e a falha apresenta ícone e orientação acessível. A serialização e a Clipboard API foram preservadas. `aria-busy`, `aria-disabled`, guarda de operação e região de status impedem confirmação prematura e duplicação enquanto a operação está pendente.

O novo `Tooltip` associa descrição por `useId`/`aria-describedby`, preservando os demais atributos e handlers do botão. Abre por hover/foco, permanece ao mover o ponteiro sobre seu conteúdo, fecha por Escape e não recebe foco. A geometria é corrigida dentro do viewport, inclusive com texto ampliado; a posição pode mudar para cima quando houver espaço insuficiente abaixo. Listeners e `ResizeObserver` são removidos ao fechar.

`AssistantBubble` concentra exatamente a superfície existente. A renderização embutida usa container sem nome ARIA; o `article` externo identifica a mensagem. `AssistantProcessing` recebe `state: waiting | delayed`, `active`, `announce` e `embedded`; `active` controla somente a animação. Os textos são os de AI-S08/AI-S09 e do catálogo documental, reutilizados no catálogo da aplicação. Não existem timer de demora, porcentagem ou etapas narrativas.

`AssistantReply` recebe uma união discriminada: `processing`, com espera normal/prolongada, ou `success`, que exige `CareerResponse`. A mesma superfície permanece no DOM; sua altura é interpolada entre dimensões reais. O loading sai e a resposta entra, sem deslocar a origem da mensagem. Foco, teclado, ponteiro, resize ou movimento reduzido concluem a apresentação. O status acessível fica fora da região ocupada, e a matriz interrompe seu loop quando o processamento termina. Não há solicitação, timeout, cancelamento ou streaming implementados.

No fluxo principal, `CareerMotionEffects` usa palavras nos quatro títulos curtos e movimento de quatro pixels de referência por parágrafos/seções, obtido de `--ds-space-xs`. Os blocos mantêm HTML íntegro, e `SplitText` fornece o texto acessível completo, revertendo ao concluir ou interromper. A leitura de durações aceita `ms` e `s`. `CareerMotion` também registra interação precoce com controles, impedindo uma entrada tardia após o foco do usuário.

## Auditoria dos controles

| Controle | Verificações realizadas | Resultado |
|---|---|---|
| Menu responsivo | Nome, `aria-expanded`, `aria-controls`, `aria-current`, Enter/Espaço/Tab, Escape/foco, seleção de rota, links inertes e reversão durante contração | Preservado, sem alteração do componente ou de sua animação |
| ThemeToggle | `fieldset`/`legend`, nomes, estado exclusivo, teclado, claro/escuro/sistema, persistência e preservação do rascunho | Preservado |
| Copiar resposta | Ícone, nome, tooltip, foco, cursor/estados, alvo, operação pendente, sucesso real, rejeição, serialização, seleção e movimento reduzido | Refinado |
| Nova conversa | Botão nativo, reset e retorno do foco ao composer | Preservado |
| Pergunta sugerida | Botão nativo e ativação por teclado, preenchimento sem envio automático | Preservado |
| MessageComposer | Formulário, label, descrição/privacidade, feedback associado, `aria-invalid`, teclado e alvo | Preservado |
| Sobre este assistente | `details`/`summary`, Enter/Espaço, estado nativo, manutenção do foco e alvo | Preservado; expansão animada apenas recomendada para etapa futura |

### Problemas corrigidos

| Antes | Depois | Por quê |
|---|---|---|
| Cópia com rótulo visual no desktop e `title` nativo | Ícone em todas as larguras e tooltip com descrição acessível | Mantém dimensões e permite descoberta por teclado |
| Tooltip relativo ao acionador podia ficar em `x = -102px` a 200% | Contenção geométrica; no caso validado, `x = 16px` | Evita conteúdo fora da tela sem mudar o Design System |
| Tooltip aberto por hover não recebia Escape com foco em outro controle | Listener temporário de teclado enquanto aberto, com cleanup | Permite dispensar o conteúdo sem mover o foco ou o ponteiro |
| Foco antes da montagem do efeito não impedia entrada tardia da conversa | Interação precoce considerada nos dois escopos de motion | Mantém estabilidade enquanto o usuário opera controles |
| Lista de mensagens com marcadores removidos por CSS | `role="list"` explícito no `ol` | Preserva semântica conforme a orientação documentada para Safari, sem alterar a aparência |
| Nome ARIA também nos containers genéricos embutidos da composição nova | Nome somente no `article` semântico | Evita nomes proibidos em containers genéricos |
| Palavras longas transbordavam na prévia com texto ampliado | Reflow equivalente ao contexto da aplicação | Mantém a demonstração legível no mobile |

Os problemas do tooltip e dos containers embutidos foram identificados e corrigidos durante a implementação da solução nova. O ajuste de lista segue a [nota de acessibilidade de list-style](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/list-style#accessibility); o de containers segue a [definição de generic](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/generic_role). Não houve teste manual de Safari ou leitor de tela.

## Referências e Skills

- [Logo Loading Mark — Transitions.dev](https://transitions.dev/studio.html?id=cax5tly0RYr): inspecionado no Chrome DevTools, incluindo preview, CSS e comportamento de estados. A referência combina desenho do logo, glow e troca de mensagens. Foram aproveitados indicador discreto e continuidade de estado, adaptados à matriz e aos textos reais de UX. Paleta e narrativa automática não foram incorporadas.
- [TasteCode](https://tastecode.dev/): inspeção da página renderizada e animações ativas. Foram observadas entrada coordenada do hero, texto acessível estável e demonstração animada de conversa. Aplicados ritmo por blocos e foco em títulos curtos; a resposta continua completa durante a apresentação.
- Skills consultadas: `design-taste-frontend-v1`, `emil-design-eng`, `transitions-dev` e `transitions-polish`, com `09-icon-swap`, `10-success-check`, `17-tooltip`, `28-thinking-states`, `31-matrix-loader`, `04-text-states-swap` e `07-panel-reveal`. Serviram para finalidade, ergonomia, interrupção, origem, stagger e feedback, respeitando os tokens do projeto.
- Context7: documentação oficial de React, GSAP/`@gsap/react`, SplitText e Webpack Node API. O guia instalado do Next.js também foi consultado. Não foram instaladas dependências.

## Tokens, arquitetura e performance

CSS cuida de troca de ícones, traço de confirmação, tooltip e matriz de espera. GSAP Timeline, CustomEase, `useGSAP`, escopo local, `matchMedia` e revert cuidam das coreografias. SplitText é restrito aos títulos marcados; parágrafos e listas não são fragmentados.

São consumidos `--ds-duration-fast`, `--ds-duration-normal`, `--ds-duration-slow`, `--ds-motion-surface-duration`, `--ds-motion-message-duration`, `--ds-motion-text-duration`, `--ds-motion-stagger`, `--ds-motion-enter-ease`, `--ds-motion-message-scale`, `--ds-motion-press-scale` e os espaçamentos existentes. A matriz combina a duração de superfície em um ciclo contínuo. Coordenadas SVG, uma revolução completa e offsets medidos do layout são geometria, sem nova escala visual. Nenhum token global foi alterado.

O balão persistente não escala texto; anima altura apenas durante a transição solicitada. Não há atualização de estado React por frame ou timer que invente etapas. Movimento reduzido remove loops e deslocamentos. Os efeitos deixam o conteúdo integral disponível e terminam ao interagir. Não há alegação de FPS garantido ou redução de consumo de memória sem medição.

`AssistantProcessing` e `AssistantReply` não são importados pelo fluxo principal. A busca nos bundles de produção não encontrou seus identificadores; o CSS de suporte é compartilhado. [scope-integrity.json](scope-integrity.json) registra dez arquivos protegidos inalterados, incluindo menu, tema, composer, controlador demonstrativo, dados, tokens, `package.json` e `yarn.lock`.

## Demonstração isolada

Com Node/Yarn do projeto, a partir da raiz:

```sh
yarn build
node ui-ux/prototypes/portfolio-ai/conversation-a11y-refinement/preview-server.cjs 3101
```

Abra a [prévia local](http://localhost:3101/). Os controles mudam os estados manualmente, com aviso explícito de ausência de backend. Não existe prazo automático para concluir a espera. A porta é configurável. Reinicie a prévia após alterar seus arquivos-fonte: o bundle é compilado na inicialização.

`preview.tsx` importa os componentes reais. `tsx-loader.cjs` usa TypeScript instalado, e `preview-server.cjs` utiliza o Webpack já distribuído pelo Next.js. O bundle é gerado em diretório temporário, fora do repositório. A prévia serve o CSS compilado da aplicação e seu CSS documental, com tokens existentes. Um rebuild simultâneo não encerra o servidor: o CSS é redescoberto por requisição e indisponibilidade transitória recebe resposta controlada. A prévia não modifica o App Router e não é publicada pela aplicação.

## Validações executadas

[validation-results.json](validation-results.json) registra as verificações finais com Playwright/Chrome. Foram concluídas **53 verificações funcionais/semânticas**, **32 cenários de reflow da aplicação**, **12 cenários da prévia** e **62 pares de contraste**.

| Validação | Resultado |
|---|---|
| Clipboard real | 1.237 caracteres preservados, inclusive títulos, listas e aviso |
| Operação pendente e falha | Promise controlada para verificar ausência de sucesso prematuro, duplicação e rejeição por `NotAllowedError`; nenhuma espera artificial foi adicionada à aplicação |
| Cópia/seleção durante entrada | Conteúdo integral disponível no estado `running`; seleção preservada |
| Revelação | Quatro títulos com nome acessível completo; oito itens de lista preservados; revert e interrupção por foco confirmados |
| Loading e transição | Mesma superfície/posição, alturas intermediárias, retorno à altura natural e encerramento dos 16 loops ao chegar à resposta |
| Cleanup | No unmount durante transição: listeners `4 → 0`, observer `1 → 0`; nenhuma mutação de animação no balão destacado durante a janela observada; remontagem sem duplicação |
| Responsividade | Aplicação em 320, 390, 768 e 1440px, dois temas, estado inicial/resposta e texto 100%/200%; prévia em 320, 390 e 1440px nos dois temas |
| Contraste | 62 pares aprovados nos limiares aplicáveis de texto/controles; não é auditoria integral de toda a plataforma |
| Movimento reduzido | Conteúdo imediato, sem deslocamento, loops ou altura residual |
| Next.js DevTools | Quatro rotas existentes; nenhuma rota pública de demonstração; sem erros de runtime/configuração na consulta final |
| Tipagem | `yarn tsc --noEmit` aprovado; tipagem explícita da prévia também executada, pois protótipos são excluídos da descoberta padrão |
| ESLint | Zero erros; quatro avisos preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` |
| Build | `yarn build` aprovado; quatro rotas de produto estáticas |
| Git | `git diff --check`, `git diff --stat` e `git status --short` conferidos no encerramento |

Diagnósticos de desenvolvimento foram preservados separadamente no JSON; a falha transitória do servidor de prévia durante rebuild foi corrigida. As verificações finais de navegador não registraram erros. Não foram feitas alterações em configurações de testes, CI ou dependências.

## Arquivos criados e modificados

Criados em `src/components/`: `Tooltip.tsx` e, em `portfolio-ai/`, `AssistantBubble.tsx`, `AssistantProcessing.tsx`, `AssistantReply.tsx`.

Modificados: `src/app/globals.css`; `AssistantIcon.tsx`, `AssistantMessage.tsx`, `CareerMotion.tsx`, `CareerMotionEffects.tsx`, `Conversation.tsx`, `CopyResponseButton.tsx`; `src/utils/pt-BR.json`; README principal, índice de protótipos e especificações de motion. Nenhum arquivo de aplicação foi removido.

Este diretório contém seis arquivos da prévia (`preview.tsx`, `preview.css`, `index.html`, `tsx-loader.cjs`, `preview-server.cjs` e este relatório), dois registros JSON, capturas e duas gravações. Exportações e evidências anteriores foram preservadas.

## Evidências visuais

| Contexto | Claro | Escuro |
|---|---|---|
| Cópia desktop | [Tooltip](main-1440-light-tooltip.png) | [Tooltip](main-1440-dark-tooltip.png) |
| Cópia mobile | [Tooltip](main-390-light-tooltip.png) | [Tooltip](main-390-dark-tooltip.png) |
| Processamento desktop | [Espera](preview-1440-light-waiting.png) / [Resposta](preview-1440-light-success.png) | [Espera](preview-1440-dark-waiting.png) / [Resposta](preview-1440-dark-success.png) |
| Processamento mobile | [Espera](preview-390-light-waiting.png) / [Resposta](preview-390-light-success.png) | [Espera](preview-390-dark-waiting.png) / [Resposta](preview-390-dark-success.png) |

[Erro de cópia simulado](main-390-dark-copy-error.png) e [sucesso de cópia](main-390-dark-copy-success.png).

Gravações: [processamento → resposta](processing-to-response.webm) e [revelação textual → cópia](text-reveal-and-copy.webm). As capturas da aplicação ocultam apenas o indicador de desenvolvimento do Next.js. As gravações são evidências de desenvolvimento, não benchmarks de produção.

## Melhorias futuras avaliadas, sem implementação

| Melhoria | Recomendação |
|---|---|
| Textarea com crescimento automático | Pode reduzir esforço em perguntas maiores. Limitar pelo espaço disponível, preservar edição/IME/quebras de linha e testar teclado virtual e texto ampliado antes de substituir o resize atual |
| Composer persistente | Útil em conversas extensas. Avaliar sticky dentro de um contexto de rolagem definido, sem cobrir conteúdo ou foco; validar safe areas e viewport do teclado móvel |
| Voltar à mensagem recente | Oferecer ação explícita quando o usuário estiver distante do fim. Não reposicionar automaticamente durante seleção/leitura; respeitar movimento reduzido e anunciar apenas novidades reais |
| Expansão de Sobre este assistente | Preservar `details`/`summary` e foco. Se animada futuramente, usar duração curta e altura natural; evitar deslocar a primeira dobra ou prolongar ações de teclado |

## Limitações e pendências

Pendente a homologação visual. Não foram realizados testes manuais com leitores de tela, Safari/Firefox, dispositivos físicos ou certificação WCAG. Texto a 200% foi emulado pela fonte da raiz. Não houve medição integral de memória ou performance de produção.

A futura integração deverá fornecer estados reais, associar cada resultado à conversa correta, controlar envio duplicado e definir o limiar legítimo de espera prolongada. Streaming e cancelamento continuam condicionados a suporte real. Nada disso foi simulado no fluxo principal.

Não houve commit, merge ou push. Sugestão: `feat(portfolio-ai): refina acessibilidade e transições de resposta`.
