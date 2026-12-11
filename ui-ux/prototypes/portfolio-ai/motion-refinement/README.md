# Portfolio AI — refinamento de motion e experiência

Implementação iniciada em **10/12/2026**, recuperada e concluída em **11/12/2026**, na branch `dev`. O usuário autorizou a evolução visual do conceito Figma, GSAP, tematização compartilhada e novos Motion Tokens. A homologação visual final pelo usuário permanece pendente.

## Recuperação e planejamento

A interrupção por limite de utilização ocorreu na revisão final, após implementar o refinamento, executar testes de navegador e produzir capturas e vídeo. A última tentativa de ajuste de formatação/documentação não foi executada pela ferramenta; os comandos finais não tinham resultados finais recuperáveis. Este relatório ainda não existia.

Na retomada foram consultados novamente `AGENTS.md`, prompts 10/07/09, diffs completos, arquivos não rastreados, histórico e evidências. O índice Git estava vazio. O estado do workspace prevaleceu sobre as mensagens anteriores.

| Atividade | Diagnóstico da retomada | Resultado final |
|---|---|---|
| Dependências autorizadas | Instaladas: GSAP 3.15.1 e @gsap/react 2.1.2; package e lock coerentes | Preservadas, sem reinstalação |
| Composição e microinterações | Implementadas; revisão visual e funcional recuperada | Conferidas novamente no navegador |
| GSAP, SplitText e cleanup | Implementados; 13 testes de motion e 11 de aprimoramento progressivo recuperados | Revalidados fluxo, interrupção, restauração e listeners |
| ThemeToggle | Implementado; 11 verificações recuperadas | Persistência, sistema, SSR e sincronização preservados |
| Responsividade | 48 cenários registrados, sem falhas | Mais 12 cenários conferidos na retomada |
| Documentação | Parcial; relatório ausente e link incorreto na especificação | Relatório criado, link e descrição dos tokens corrigidos |
| Código | Pequena inconsistência de indentação no JSX da sugestão | Corrigida sem mudança funcional |
| Validações finais | Resultados anteriores sem fechamento da execução | Reexecutadas e registradas em `technical-results.json` |

Não foram usados reset, clean, reversões, commits, merges ou pushes. Hashes de 71 arquivos existentes no início da atividade foram comparados: dados demonstrativos, fontes, Stitch e capturas anteriores permanecem preservados. O documento histórico de motion recebeu somente o registro posterior autorizado e a correção de seu link.

## Diagnóstico e composição

A avaliação inicial ocorreu no Chrome, nos estados vazio e de sucesso, antes das alterações. Botões exibiam cursor `default`, a resposta não tinha entrada coordenada e o contexto disputava a atenção com a conversa. Não havia controle de tema.

| Antes | Depois | Por quê |
|---|---|---|
| Aparência editorial uniforme | Pergunta em balão de marca e resposta editorial contínua | Reconhecer os autores e a natureza conversacional |
| Contexto extenso sempre aberto | Informações adicionais em `details` nativo; identificação compacta em telas menores | Aproximar a tarefa principal sem remover as explicações |
| Composer com pouca diferenciação | Campo sobre superfície própria e borda/elevação ao receber foco | Comunicar onde escrever e qual ação executar |
| Controles predominantemente textuais | Ícones locais, hover, pressão e feedback de cópia | Tornar ações identificáveis e confirmar resultados reais |
| Cursor padrão nos botões | Política compartilhada de cursores | Comunicar affordance de maneira consistente |
| Tema alterável somente pelo atributo | Claro, Escuro e Sistema na navegação compartilhada | Tornar a preferência acessível nas quatro rotas |

O workspace desktop usa até 1152px, contexto flexível, intervalo de 64px e coluna conversacional de até 768px. O padding interno deixa aproximadamente 718px para leitura. Abaixo de `xl`, a composição é empilhada. No mobile, “Modo demonstração” continua explícito e os avisos completos ficam disponíveis na expansão nativa. O composer permanece no fluxo natural, sem sobrepor respostas ou foco.

## Componentes e arquivos

```text
src/components/
├── ThemeToggle.tsx                    # novo: preferência compartilhada
├── Sidebar.tsx                       # integra o controle à navegação
└── portfolio-ai/
    ├── CareerAssistant.tsx           # composição Server preservada
    ├── CareerContext.tsx             # contexto e disclosure nativo
    ├── CareerMotion.tsx              # novo: DOM, foco e fronteira de carregamento
    ├── CareerMotionEffects.tsx       # novo: GSAP isolado, sem conteúdo próprio
    ├── DemoConversationFlow.tsx      # estado local e apresentação inicial
    ├── Conversation.tsx              # composição Server das mensagens
    ├── UserMessage.tsx               # balão e alvo de foco
    ├── AssistantMessage.tsx          # resposta integral e blocos de entrada
    ├── CopyResponseButton.tsx        # cópia real e ícone de resultado
    ├── MessageComposer.tsx           # campo e ação de envio
    └── AssistantIcon.tsx             # SVGs locais ampliados
src/lib/theme.ts                      # novo: preferência, assinaturas e script prepaint
```

Também modificados: `src/app/layout.tsx`, `src/app/globals.css`, `src/styles/design-tokens.css`, `src/utils/pt-BR.json`, README da aplicação e [especificação histórica de motion](../figma/motion-specifications.md). O catálogo ganhou somente quatro rótulos de tema e “Sobre este assistente”. Os catálogos documentais e os contratos de dados não foram alterados.

As alterações de `package.json` e `yarn.lock` já estavam presentes no início da primeira execução e foram preservadas por hash. Nenhuma dependência adicional foi instalada. Não houve remoção de arquivos.

## Coreografia, GSAP e acessibilidade

GSAP Core/Timeline, SplitText, CustomEase e `useGSAP()` são os únicos recursos de animação importados. A [licença oficial Standard No Charge](https://gsap.com/community/standard-license/) foi consultada na primeira execução: permite o uso destes recursos na aplicação, sem contratação; contém restrições para ferramentas visuais de criação de animações concorrentes. Não foi tratada como licença MIT.

- Entrada inicial: identificação, contexto, apresentação, sugestão e composer são coordenados por opacidade, deslocamento e stagger. A sequência não reinicia a cada edição ou troca de tema.
- Pergunta: entrada pela direita, deslocamento curto e escala discreta; comunica a origem da mensagem.
- Assistente: cabeçalho, introdução e seções entram por blocos. Apenas um título curto é dividido em palavras. Não existe revelação de toda a resposta palavra a palavra.
- SplitText usa `aria: auto`, apenas em texto simples, quando as fontes estão carregadas. O HTML original é restaurado ao concluir, interromper ou desmontar a animação. A resposta completa permanece no DOM.
- Pointer, teclado, foco, resize e conclusão do carregamento das fontes encerram a apresentação. O modo reduzido remove deslocamentos e revela imediatamente o conteúdo. Reativar motion não repete mensagens concluídas.
- `useGSAP`, escopo local, `revertOnUpdate`, `matchMedia().revert()` e `AbortController` tratam desmontagem, Strict Mode e eventos. Os handlers apenas concluem uma timeline existente; não criam tweens fora do contexto.
- O envio válido focaliza a pergunta recém-apresentada e só ajusta a rolagem se esse alvo estiver fora da janela. Sugestão e nova conversa focalizam o campo. Não há scroll hijacking, pinning ou animação reversível de mensagens.

O motor é carregado dinamicamente depois que o elemento de escopo está montado. O HTML e as ações independem desse carregamento. Se o chunk falhar, o fallback não substitui o conteúdo. A entrada inicial é dispensada quando o carregamento é tardio ou o usuário já interagiu, para evitar ocultar conteúdo que ele começou a usar. Nenhuma ação espera o término da animação.

Hover e pressão são CSS; foco não é animado. Os alvos de entrada GSAP e pressão CSS foram separados para evitar disputa pelo mesmo transform. A seleção de texto e a cópia não dependem do HTML fragmentado: `responseToPlainText()` continua recebendo os dados originais.

## Motion Tokens

Adicionados em `src/styles/design-tokens.css`, sem modificar os valores das escalas existentes:

| Token `--ds-motion-*` | Valor | Consumidor / finalidade |
|---|---|---|
| `surface-duration` | 480ms | Entrada inicial do workspace |
| `message-duration` | 360ms | Entrada de pergunta e blocos da resposta |
| `text-duration` | 420ms | Título curto com SplitText |
| `stagger` | 55ms | Cadência entre blocos/palavras |
| `enter-distance` | `var(--ds-space-lg)` | Deslocamento de entrada inicial |
| `message-distance` | `var(--ds-space-md)` | Deslocamento das mensagens |
| `message-scale` | 0.985 | Pergunta e entrada de ícones |
| `press-scale` | 0.97 | Feedback CSS de pressão |
| `icon-rotation` | -12deg | Entrada do ícone de tema/cópia |
| `enter-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | Curva compartilhada, convertida por CustomEase |

Durações CSS em ms são convertidas para segundos no GSAP; distâncias em rem usam o tamanho de fonte da raiz. A media query existente zera as novas durações/distâncias e neutraliza escalas/rotação. As microinterações continuam usando os tokens de 120/160ms. Não foram adicionadas cores, fontes, sombras ou escalas de espaçamento paralelas.

## ThemeToggle e cursores

O fieldset possui legenda acessível e três botões com `aria-pressed`, rótulos visíveis e ícones decorativos. Teclado, foco e área mínima de interação foram conferidos. `useSyncExternalStore` mantém o primeiro render SSR determinístico; um script estático no `head` resolve a preferência antes da pintura. `suppressHydrationWarning` fica restrito ao `html`, cujos atributos são atualizados pelo script.

`data-theme` aplica os tokens existentes. `localStorage` mantém a preferência; eventos de armazenamento sincronizam abas e `matchMedia` acompanha o sistema quando selecionado. Se o armazenamento for bloqueado, a escolha continua funcionando no documento atual. Não há Theme Provider, transição global de cores ou persistência de conversas.

`globals.css` aplica pointer a links, botões habilitados, summary e controles acionáveis. Campos mantêm cursor de texto, desabilitados usam `not-allowed` e cópia pendente mantém cursor de espera. Elementos decorativos não recebem pointer.

## Evidências e comparação

As imagens `before-*` foram copiadas das capturas preservadas da atividade 09; a mesma interface foi reinspecionada ao iniciar esta atividade. As capturas posteriores registram o refinamento. O indicador de desenvolvimento é ocultado somente na captura. Foco é retirado apenas para comparar a aparência Default, sem mudar o comportamento da aplicação.

| Evidência | Arquivo |
|---|---|
| Antes, estado inicial | [before-empty.png](before-empty.png) |
| Antes, resposta integral | [before-success.png](before-success.png) |
| Depois, inicial Light | [after-empty-light.png](after-empty-light.png) |
| Depois, resposta Light / Dark | [Light](after-success-light.png), [Dark](after-success-dark.png) |
| Mobile Dark, inicial / resposta | [Inicial](after-empty-dark-390.png), [Resposta](after-success-dark-390.png) |
| 320px com texto a 200% | [Captura](after-empty-320-text-200.png) |
| Conferência visual da retomada | [Inicial Light](resume-empty-light.png), [Resposta Dark](resume-success-dark.png) |
| Demonstração gravada em produção | [conversation-motion.webm](conversation-motion.webm) |
| Frames extraídos da gravação | [Entrada](motion-frame-entry.png), [Conversa](motion-frame-conversation.png) |

## Validações e performance

As evidências anteriores foram preservadas. Na retomada, os casos críticos foram executados novamente contra o código efetivo, sem reinstalação ou novas pesquisas de referências.

| Verificação | Resultado / evidência |
|---|---|
| Funcionalidade recuperada | 16 verificações aprovadas em [functional-results.json](functional-results.json) |
| Motion recuperado | 13 verificações em [motion-results.json](motion-results.json) |
| Carregamento progressivo | 11 verificações, inclusive chunk GSAP bloqueado, em [progressive-enhancement-results.json](progressive-enhancement-results.json) |
| Tema recuperado | 11 verificações: sistema, reload, armazenamento bloqueado, teclado, SSR/prepaint e abas em [theme-results.json](theme-results.json) |
| Responsividade recuperada | 48/48: seis larguras × dois temas × dois estados × texto 100%/200%, em [responsive-results.json](responsive-results.json) |
| Contraste | 18 pares aprovados; ação Light 7,90:1 e Dark 8,96:1; valores em [contrast-results.json](contrast-results.json) |
| Retomada | 19 verificações críticas, 12 cenários responsivos e três checagens adicionais de tema/sistema/reload aprovados em [resume-validation.json](resume-validation.json) |
| Movimento reduzido | Confirmado após aplicar o evento da media query: todos os blocos opacos, sem transforms ou fragmentos. A leitura imediatamente após o comando de emulação antecedia esse evento; a asserção foi sincronizada |
| Integridade técnica final | Tipagem, lint, build, diff, fontes e links em [technical-results.json](technical-results.json) |
| Comandos finais | `yarn tsc --noEmit` e `yarn build` aprovados; quatro rotas estáticas. `yarn eslint .`: zero erros e quatro avisos preexistentes em `guardModernizeDelegation.mjs` |
| Git e arquivos novos | `git diff --check` aprovado; diff/status conferidos: 18 arquivos rastreados modificados, incluindo as duas alterações de dependências preexistentes, e 28 novos arquivos incluindo evidências. Nenhuma remoção; textos novos sem espaços finais e links locais válidos |

A medição de produção identificou inicialmente o chunk de animação também nas outras rotas. O carregamento dinâmico foi isolado e a nova medição encontrou o chunk somente no AI: aproximadamente **87.440 bytes, 34.582 em gzip**, incluindo o código dessa fronteira. Não é uma medição exclusiva do tamanho interno da biblioteca. Evidência: [bundle-isolation.json](bundle-isolation.json).

Uma execução local em Chrome headless registrou CLS 0, 24 amostras de intervalo entre frames, p95 de 16,8ms e máximo de 33,4ms. O carregamento registrou long tasks de 195 e 94ms; não há alegação de eliminação de tarefas longas ou garantia universal de 60fps. Métricas e etapa anterior ao isolamento constam de [performance-results.json](performance-results.json). A retomada reaproveita essas medições quando o conteúdo do chunk permanece idêntico; o hash e o tamanho atuais são conferidos no registro técnico.

## Referências e Skills

- [Awwwards](https://www.awwwards.com/): catálogo e referências da etapa anterior; adotados hierarquia, curadoria e identidade. Não foi copiada uma identidade visual nem alegada auditoria completa de motion dos sites listados.
- [GSAP Showcase](https://gsap.com/showcase/): inspeção visual do showreel e navegação; adotadas coordenação e continuidade. Vídeo de fundo, marquee e efeitos de landing page não foram transportados para o chat.
- [Transitions.dev](https://transitions.dev/): referência para feedback de pressão, troca de ícones e resultados locais; sem importar seu CSS ou sua escala.
- [GSAP React](https://gsap.com/resources/React/), [matchMedia](https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/) e [SplitText](https://gsap.com/docs/v3/Plugins/SplitText/): consultados na primeira execução. Context7 voltou a estar disponível na retomada e confirmou a documentação oficial de `@gsap/react` 2.1.2 para escopo e cleanup.
- Skills locais consultadas: [design-taste-frontend-v1](../../../../.agents/skills/design-taste-frontend-v1/SKILL.md), [emil-design-eng](../../../../.agents/skills/emil-design-eng/SKILL.md), [transitions-dev](../../../../.agents/skills/transitions-dev/SKILL.md) e [transitions-polish](../../../../.agents/skills/transitions-polish/SKILL.md). Foram usados hierarquia, finalidade, interrupção e feedback; tokens externos, blur, bounce e bibliotecas extras foram descartados.

## Limitações e pendências

Pendente a homologação visual pelo usuário. Não foram realizados testes manuais com leitores de tela, Safari/Firefox ou dispositivos móveis físicos; os testes não constituem certificação integral WCAG. Texto a 200% foi emulado pela fonte da raiz, sem alegar teste manual do zoom do navegador. Medições locais não demonstram desempenho em toda configuração de hardware.

Backends, autenticação, streaming, processamento de IA e persistência de conversas continuam fora do escopo. Os quatro produtos preservam suas identidades e funcionalidades; somente tema e política de cursor são compartilhados.

Sugestão de commit: `feat(portfolio-ai): refina experiência conversacional com motion e alternância de tema`.
