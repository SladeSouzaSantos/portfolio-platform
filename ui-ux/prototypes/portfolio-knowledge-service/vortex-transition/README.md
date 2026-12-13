# Vortex Transition — áreas internas do Knowledge Studio

> **Histórico — substituído em 13/12/2026.** A implementação atual utiliza [Modular Assembly Transition](../modular-assembly/README.md). Gravações, resultados e roteiros desta pasta documentam o vórtice anterior; seus seletores e recursos específicos não representam mais o código de produção.

Refinamento exclusivo de motion, 12/12/2026. Não houve redesenho das listagens, alteração de fixtures/contratos, novas dependências ou mudanças nas outras interfaces.

## Diagnóstico e estratégia

A versão anterior alterava `area` imediatamente e aplicava somente um fade de 160ms. Não havia saída coordenada nem continuidade entre seleção, ocultação e chegada do novo conteúdo.

Agora há destinos **solicitado** e **renderizado** distintos. A sidebar inicia o movimento do indicador ao receber a solicitação. O conteúdo React existente contrai e gira, com distorção radial contínua. Ao atingir escala zero e `visibility:hidden`, o controlador solicita o commit. Um layout effect verifica que o destino correto foi renderizado antes de iniciar a expansão inversa. Não há timeout, espera de rede ou atraso artificial.

O vórtice combina:

- `GSAP Timeline` com absorção acelerada e revelação desacelerada;
- translação vetorial curva por `feDisplacementMap`, além de rotação global moderada (32°), contração e skew discreto;
- máscara radial centrada na região **visível** de trabalho, para não concentrar o efeito fora da tela em páginas longas;
- campo vetorial Canvas de **192 × 192 amostras**, convertido em imagem técnica para SVG. R/G codificam deslocamento; esses canais não são uma paleta visual. A interface continua usando os neutros e o verde-esmeralda do DS;
- uma só camada de conteúdo real, sem clones de tabelas, capturas HTML, animação de células ou renders React por frame.

O ângulo do campo varia com a distância ao centro: isso curva as linhas do conteúdo e produz uma torção real, em vez de apenas girar um retângulo ou reduzir sua opacidade. A opacidade do conteúdo não é usada pelo vórtice.

## Tempos e tokens

Dois parâmetros específicos, restritos a `[data-module="knowledge-studio"]` em `studio.css`, correspondem aos tempos solicitados:

| Token | Valor | Uso |
|---|---|---|
| `--ds-studio-vortex-absorb-duration` | 350ms | Absorção e deslocamento do indicador da sidebar |
| `--ds-studio-vortex-reveal-duration` | 550ms | Revelação e conciliação da altura da região |

A absorção usa aceleração cúbica (`power2.in`); a revelação lê a curva compartilhada `--ds-ease-standard`. O indicador lê `--ds-motion-enter-ease`. Nenhum token global de mensagens, tema, menu, rotas ou pixel dissolve foi modificado. A configuração inicial experimental de 360/535ms foi substituída por parâmetros próprios, evitando vincular este efeito ao stagger de mensagens.

O pivô é preservado entre as duas fases. A altura fica retida na absorção e converge uma única vez durante a chegada. O conteúdo não é escalado verticalmente para preencher a nova altura. Sidebar, Header, Footer e AmbientBackground não recebem transforms do vórtice; a altura do documento pode acompanhar a diferença legítima de conteúdo. Não se trava permanentemente a página na altura da maior área.

## Interrupções, foco e acessibilidade

- Novos cliques durante a absorção atualizam o destino final, mantendo a continuidade do movimento em andamento.
- Durante a revelação, a nova absorção parte do progresso atual, sem restaurar a escala antes de contrair novamente.
- O último destino vence; a fase oculta também verifica solicitações supervenientes antes de revelar.
- `inert` impede interação com conteúdo deformado ou oculto, e `aria-busy` identifica a troca. `aria-current` acompanha a área efetivamente renderizada; o indicador visual pode antecipar o destino solicitado.
- Foco e eventual ajuste de scroll ocorrem após a conclusão, mantendo o título visível. Abas e foco do inspetor nativo continuam funcionando.
- Teclado e redução compartilhada de movimento usam troca imediata. Tab/Escape, resize, scroll, ocultação da aba ou ativação de redução encerram a transição com o destino mais recente.
- CSS/SVG indisponíveis, Canvas indisponível ou área fora do recorte visível resultam em fallback imediato. A primeira renderização não depende de uma máscara oculta por CSS.
- Todos os listeners, observadores, timelines, contextos, máscaras, imagens de deslocamento, altura e `will-change` são removidos no cleanup. A mesma infraestrutura suporta a desmontagem/reentrada do App Router.
- O fade auxiliar de estados/detalhes é preservado; ele não roda sobre o vórtice durante o commit de área. Tooltips duplicados da navegação ficam ocultos durante a coreografia.

Os filtros, páginas, seleção e prévias continuam sob responsabilidade do controlador React original. Não há cópia de dados nem alteração de contratos.

## Skills e referências

Foram aplicadas Taste Skill (`design-taste-frontend-v1`), Emil Design Engineering, Transitions.dev e Transitions Polish, subordinadas ao escopo solicitado e aos prompts 07/10. A exceção intencional à recomendação habitual de escalas próximas de 1 é a contração integral explicitamente pedida para o vórtice. Não foram incorporados Framer Motion, escalas CSS externas, efeitos perpétuos ou novas bibliotecas. Context7 foi consultado para `useGSAP`, `contextSafe` e cleanup de timelines disparadas por eventos.

## Validação e gravações

- [inspect.cjs](inspect.cjs): fases, curva radial, troca oculta, cleanup, retargeting, responsividade, temas, redução de movimento e interrupções.
- [record.cjs](record.cjs): gravações isoladas, nos dois temas. O desktop inclui uma passagem final em câmera lenta **3×**, aplicada somente à sessão de inspeção.
- [validate.cjs](../validate.cjs): regressão funcional da primeira demonstração, atualizada para aguardar a conclusão da transição e observar transforms, mantendo as demais verificações.
- [Desktop — light/dark e câmera lenta](evidence/desktop-light-dark.webm).
- [Mobile — light/dark](evidence/mobile-light-dark.webm).
- [Capturas e resultados específicos](evidence/validation.json).
- [Regressão funcional](evidence/regression/validation.json).

Os scripts usam o módulo Playwright já disponível, indicado por `PLAYWRIGHT_PATH`. Para separar capturas atuais da baseline histórica, o roteiro geral aceita `STUDIO_EVIDENCE`. As evidências originais da primeira versão foram preservadas.

| Verificação | Resultado |
|---|---|
| Regressão funcional do Studio | **145 verificações aprovadas**, sem erros JavaScript/requisições de negócio; evidência reaproveitada após o ajuste exclusivo de 360/535 para 350/550ms |
| Roteiro específico final | **149 verificações aprovadas**, com os tempos finais; duas fases, ocultação, torção, preservação de estado, cliques durante absorção/revelação, resize, Tab/Escape, redução manual/sistema, tema durante transição, fallback e saída/retorno de rota |
| Responsividade | Oito áreas em 1440, 768, 390 e 320px, nos dois temas; conteúdo final interativo e sem overflow horizontal do documento |
| Inspeção visual | Câmera lenta de 3× e frames extraídos das gravações; curvatura contínua do conteúdo, contração integral e expansão inversa, inclusive em mobile e dark |
| `yarn tsc --noEmit` | Aprovado |
| `yarn eslint .` | Zero erros; quatro avisos preexistentes no hook `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` |
| `yarn build` | Aprovado; quatro rotas pré-renderizadas estaticamente |
| Chrome / Next.js DevTools | Sem erros de runtime/configuração ou avisos no console da sessão inspecionada |
| `git diff --check` | Aprovado; branch `dev` |

As gravações finais têm aproximadamente **18,6s (desktop)** e **8,6s (mobile)**. Os arquivos `desktop-frame-*.png` e `mobile-frame-*.png` são amostras extraídas delas. Os estados históricos da primeira versão continuam em `../evidence/`, sem sobrescrita pelo refinamento.

Arquivos novos de produção: `VortexTransition.tsx` e `vortex-field.ts`. Modificados: `KnowledgeStudio.tsx`, `StudioSidebar.tsx`, `StudioMotion.tsx` e `studio.css`. Documentação e scripts ficam neste diretório e no roteiro geral do produto. `package.json`, `yarn.lock`, Design Tokens globais, layout, tema, preferências, AmbientBackground, transições globais, Home, Portfolio AI e MCP Console não foram alterados. Não houve commit ou push.

Performance: o campo tem resolução fixa e o filtro é limitado à interseção visível da região. SVG displacement/máscara ainda exigem rasterização; não se afirma que esse efeito custe o mesmo que um transform puro ou que garanta 60fps em todos os dispositivos. A amostragem da passagem em câmera lenta inclui o custo das screenshots, portanto seus intervalos de RAF não são um benchmark de produção. Homologação humana do movimento e validação em Safari/Firefox/dispositivos físicos permanecem pendentes.

Commit sugerido: `feat(knowledge-studio): adiciona transição em vórtice entre áreas`.
