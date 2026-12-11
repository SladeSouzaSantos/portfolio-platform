# Atmosfera compartilhada e transição de tema

Refinamento de 11/12/2026 na branch `dev`. Escopo: alternância de tema e fundo ambiental nas quatro rotas existentes. A composição, os balões, o composer, a navegação e o fluxo demonstrativo foram preservados. Não houve instalação de dependências, integração com backend ou alteração dos valores cromáticos existentes.

## Referências observadas

- [GBC / PHASSCODE](https://gbc.phasscode.com/): os controles de sol/lua acionam uma máscara circular desde o centro do botão. O código publicado e o arquivo local `D:/programming_portfolio/web/gbc-portfolio/web-portfolio-gameboy/src/components/ThemeToggle.tsx` foram consultados. Há duas fases de 700ms, expansão da cor de destino e retração após a troca de tema. Essa é a implementação observada, não uma suposição sobre View Transitions.
- [Federico Pian](https://www.federicopian.com/): inspecionado no navegador, incluindo canvas e reação ao deslocamento do ponteiro. A inspiração é a deformação difusa do campo ambiental; cartões, projetos, cursor, cores e composição não foram reproduzidos.
- [Estudo de caso do autor no Codrops](https://tympanus.net/codrops/2024/10/02/case-study-federico-pian-portfolio-2024/): descreve fragment shader com ruído Simplex, coordenadas corrigidas pelo aspecto, influência do ponteiro e mistura de cores. O projeto adota os princípios de distorção, campo contínuo e interpolação; não importa o shader, assets, TresJS ou Three.js da referência.
- Context7/MDN: `Document.startViewTransition`, `ready`, `finished`, `skipTransition`, pseudo-elementos, perda/restauração de contexto e liberação de recursos WebGL. Também foram consultados os guias instalados de Client Components e lazy loading do Next.js.

Skills utilizadas: `design-taste-frontend-v1`, `emil-design-eng`, `transitions-dev` e `transitions-polish`. Direção autoral, propósito do movimento, continuidade, interrupção, easing e custo guiaram a solução. Não foram importados tokens, estilos ou dependências recomendados pelas Skills. A autorização desta tarefa prevalece sobre suas sugestões genéricas de layout, paleta ou bibliotecas.

## Transição de tema

Foi escolhida uma revelação circular do próprio tema novo, em vez da máscara cromática opaca em duas fases do GBC. A origem é o centro do botão acionado por mouse ou teclado; o raio alcança a esquina mais distante do viewport. A adaptação mantém a continuidade observada, reduz a duração e dispensa bloquear o controle por toda a animação.

`theme-transition.ts` coordena snapshots nativos e Web Animations API. A duração de 480ms referencia `--ds-motion-surface-duration`; a curva referencia `--ds-ease-standard`. Os pseudo-elementos usam composição normal e ordem explícita, sem crossfade simultâneo que lave o texto. A camada de transição não captura o ponteiro.

Uma revisão crescente invalida callbacks antigos. Cliques consecutivos cancelam a apresentação anterior e a última preferência vence. Foco, conversa, rascunho e componentes não são remontados. Interação externa, seleção, resize, ocultação ou mudança para movimento reduzido encerram a apresentação. Navegação, mudanças do sistema e sincronização entre abas também cancelam snapshots anteriores.

Sem View Transition API, uma classe temporária aplica transições exclusivamente de cor, fundo, borda, preenchimento, traço e sombra nos elementos visuais enumerados. Não há `transition: all`, interpolação de geometria ou animação na inicialização. Com movimento reduzido, o tema muda imediatamente. A inicialização anterior à pintura, `data-theme`, `data-theme-preference` e armazenamento local foram preservados. O script estático foi ampliado com listeners temporários de sistema/storage até a assinatura do cliente assumir; a assinatura também reconcilia a preferência persistida. Isso corrige a condição de corrida observada em uma aba que recebia o evento antes de hidratar, sem manter listeners duplicados após a conexão.

## AmbientBackground

`AmbientBackground` é um Client Component pequeno no Root Layout. O caminho ativo consulta os identificadores existentes de `src/data/modules.ts`; o próprio container recebe `data-module`, sem aplicar a marca do produto ao Header, navegação ou Footer. Isso permite ler os aliases cromáticos corretos com `getComputedStyle`, inclusive nos módulos cuja página ainda é introdutória.

O renderer é carregado por importação dinâmica após a montagem. A composição CSS estática existe desde o SSR. Uma única superfície fixa ocupa o viewport, com `pointer-events: none`, `aria-hidden`, nenhum elemento focalizável e `z-index: -1` no contexto isolado do `body`. Não ocupa espaço no layout nem adiciona overflow. Menus e tooltips permanecem acima; o `ErrorModal` existente continua usando `dialog`/top layer nativos. Seu código foi inspecionado, sem modificar ou integrar o modal em novas páginas.

### Escolha técnica e algoritmo

Gradientes CSS e formas transformadas seriam suficientes para o fallback, mas mantêm contornos reconhecíveis quando deslocados. O shader local permite deformar o próprio campo, atendendo à solicitação de manchas sem círculos rígidos.

`ambient-shaders.ts` contém um triângulo que cobre o viewport e um fragment shader sem texturas. O campo usa value noise interpolado em três frequências. Dois campos deslocam as coordenadas antes da amostragem final, produzindo dobras irregulares. Outros campos modulam densidade e mistura. Tempo avança lentamente; a posição normalizada do ponteiro modifica o campo local com influência suave, deslocamento indireto e intensidades diferentes. Não há partículas, trilhas, spotlight rígido ou distorção do texto.

Posição e presença usam suavização exponencial independente da taxa de frames, com inércia de 650ms. Ao sair da janela ou perder foco, a posição-alvo retorna ao centro e a influência decai até repousar. Valores por frame ficam em variáveis locais, sem renderizações React contínuas. O relógio e o contexto persistem durante navegação SPA e trocas de tema.

### Tokens e intensidades

Todos os acréscimos ficam na folha central de tokens. Nenhuma cor anterior foi alterada ou copiada para JavaScript/GLSL.

| Token novo | Valor/papel |
|---|---|
| `--ds-theme-duration` | Alias de `--ds-motion-surface-duration` |
| `--ds-theme-ease` | Alias de `--ds-ease-standard` |
| `--ds-ambient-base` | `--ds-background` |
| `--ds-ambient-ink` | `--ds-primary` no escopo atual |
| `--ds-ambient-soft` | `--ds-border` |
| `--ds-ambient-intensity` | Limite de pigmentação: Home 0,24; AI 0,13; MCP 0,07; Knowledge 0,09 |
| `--ds-ambient-speed` | Home 0,28; AI 0,20; MCP 0,14; Knowledge 0,16 |
| `--ds-ambient-scale` | 3,4, escala do campo |
| `--ds-ambient-distortion` | 2,6, deformação de coordenadas |
| `--ds-ambient-inertia` | 650ms, suavização do ponteiro |
| `--ds-ambient-fps` | Teto de 30 desenhos/s |
| `--ds-ambient-dpr` | Teto de 0,75 para resolução interna |
| `--ds-ambient-pixels` | Orçamento inicial máximo de 260.000 pixels, sujeito a arredondamento |

A Home mantém a identidade neutra. O AI deriva índigo, o MCP ciano e o Knowledge esmeralda, nos valores efetivos de cada tema. O shader mistura esses tokens com a base sem produzir cores externas à composição autorizada. Superfícies dos controles, cards e balões permanecem opacas. No fallback cromático, as cores do canvas são interpoladas; na revelação nativa, a paleta do novo snapshot é atualizada sem reiniciar o relógio.

## Acessibilidade, pausa e fallback

Movimento contínuo recebe um controle nativo no rodapé: “Pausar movimento do fundo” / “Retomar movimento do fundo”. É operável por teclado, usa alvo e foco do Design System e persiste a escolha localmente. Não é um novo controle de negócio. A preferência de movimento reduzido prevalece e apresenta o estado “Movimento do fundo reduzido”.

Em touch/ponteiro impreciso, o renderer desenha uma composição estática. Com movimento reduzido, também desativa reação ao mouse e loops. Não são usados sensores. Página oculta suspende o RAF; retomada reinicia somente o agendamento, sem acumular o tempo oculto.

Falha de importação, indisponibilidade de WebGL/Canvas 2D, erro de compilação do shader ou perda de contexto mantém o fallback CSS. A perda de contexto encerra desenhos; a restauração recria programa, shaders e buffer. Cleanup aborta listeners, remove assinaturas e observadores, cancela RAF, libera os recursos e remove o canvas. A proteção da importação assíncrona evita montar um renderer já descartado em Strict Mode.

## Validação e evidências

Os resultados executados ficam em [validation-results.json](validation-results.json), a integridade dos arquivos preservados em [scope-integrity.json](scope-integrity.json) e os tamanhos dos chunks em [bundle-results.json](bundle-results.json). O roteiro [validate.cjs](validate.cjs) registra verificações, capturas e vídeo; `--tail` permite repetir somente a etapa final sem descartar evidências válidas da matriz anterior.

Resultado final: **31 verificações funcionais/semânticas**, **24 cenários responsivos** e **24 pares de contraste**, todos aprovados, sem erros finais de navegador. O roteiro foi ajustado durante a execução para aguardar estados reais e selecionar o menu da aplicação, distinguindo-o do botão de desenvolvimento do Next.js. A condição de corrida entre abas motivou a correção descrita acima.

Foram exercitados mouse e teclado, cliques rápidos, persistência, preferência de sistema, sincronização entre abas, preservação de foco/rascunho/conversa, cópia real, seleção, envio e nova conversa. Também foram exercitados pausa, movimento reduzido, retorno do ponteiro ao repouso, perda/restauração real de contexto via `WEBGL_lose_context`, fallback sem WebGL, fallback sem View Transitions e reutilização do canvas pelo App Router.

A matriz cobre quatro rotas × dois temas × três larguras (390, 768 e 1440px). Há capturas desktop/mobile de cada módulo nos dois temas. `theme-reveal-frame.png` registra a revelação, `webgl-fallback.png` o fallback, e `pre-hydration-dark.png` a aplicação antes da hidratação, com chunks bloqueados intencionalmente. O vídeo [theme-and-ambient.webm](theme-and-ambient.webm) registra a sequência de validação; [tail-validation.webm](tail-validation.webm) registra a verificação adicional final. Vídeos temporários de codificação, sem vínculo documental, foram removidos deste diretório novo.

O contraste foi calculado para texto principal, secundário e cor primária, amostrando os limites de pigmentação da base até cada pigmento. São 24 pares nos dois temas/quatro rotas, com limiar de 4,5:1. Superfícies opacas e seus pares anteriores foram preservados. Isso não equivale a certificar todos os estados transitórios ou toda a plataforma.

O teste de `visibilitychange` registra `nativeHidden`: quando o Chrome headless não oculta a página ao trocar de aba, o teste simula a propriedade e dispara o evento, exercitando o handler real. Não confundir esse caso com homologação manual de gerenciamento de abas do navegador.

Para reproduzir, use uma instalação existente de Playwright indicada por `PLAYWRIGHT_PATH`, Node/Yarn do projeto e a aplicação na porta 3000. Não é necessário instalar dependências no repositório. `CHROME_PATH` pode indicar outro executável local compatível. Os artefatos não são rotas nem recursos publicados pela aplicação.

## Performance e limites

O canvas usa contexto de baixo consumo, sem antialias, profundidade, stencil ou texturas. A resolução considera viewport, DPR e orçamento; o orçamento diminui após frames lentos sustentados e não cresce automaticamente durante a sessão. O teto de desenhos não depende da taxa de atualização do monitor; o agendamento preserva a fração de intervalo para evitar perder frames apenas por arredondamento do RAF.

A medição no JSON informa taxa de desenhos, resolução, duração da amostra e long tasks observadas. Foi realizada em ambiente de desenvolvimento, Chrome headless e com gravação: não representa FPS garantido, uso de CPU/GPU em hardware físico ou ganho sobre a versão anterior. O chunk que contém o renderer é carregado separadamente; o relatório de bundle registra bytes e gzip, sem alegar diferença total na aplicação.

Uma amostra adicional em produção local, sem gravação, foi executada pelo [profile-production.cjs](profile-production.cjs): **91 desenhos em 3.008,5ms (30,25/s)**, canvas **612 × 425**, nenhuma long task e nenhum erro na janela observada. O navegador identificou ANGLE/Direct3D11 com NVIDIA GeForce GTX 1650. O arquivo [production-performance.json](production-performance.json) preserva os dados; não mede porcentagem de CPU/GPU nem certifica desempenho em outros dispositivos. O servidor temporário dessa medição foi encerrado pelo próprio roteiro.

O chunk assíncrono contendo renderer/shader mede **6.500 bytes**, **2.980 bytes em gzip**, conforme o build final. As amostras de desenvolvimento variaram sob gravação/carga; o resultado final desse roteiro foi 29,84 desenhos/s. Não há comparação controlada com uma baseline anterior.

`yarn tsc --noEmit`, `yarn eslint .` e `yarn build` foram aprovados. O lint não apresentou erros; permanecem quatro avisos preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`. O build mantém quatro rotas de produto estáticas. Next.js DevTools retornou `configErrors: []` e `sessionErrors: []`; a consulta final ao console do Chrome também não apresentou erros/avisos. `git diff --check`, `git diff --stat` e `git status --short` foram conferidos no encerramento.

Permanecem para homologação dispositivos físicos, Safari/Firefox, leitores de tela e profiling detalhado de CPU/GPU e memória. A avaliação visual final do usuário permanece pendente.

## Arquivos e preservação

Criados: `AmbientBackground.tsx`, `AmbientMotionToggle.tsx`, `ambient-preference.ts`, `ambient-renderer.ts`, `ambient-shaders.ts`, `theme-transition.ts`, este relatório, scripts e evidências.

Modificados: Root Layout, Footer, ThemeToggle, `theme.ts`, CSS global, folha de tokens, catálogo pt-BR e índices documentais. Não foram alterados balões, composer, dados, controlador demonstrativo, efeitos GSAP existentes, menu responsivo, dependências ou rotas.

Sugestão de Conventional Commit: `feat(ui): adiciona fundo orgânico e transição suave de tema`.

Nenhum commit, merge ou push foi realizado.
