# Pixel Grid Transition — dissolução refinada

> Evolução posterior: a [rodada cromática](../pixel-tones/README.md) introduziu três tonalidades, preservando o movimento desta etapa. As evidências abaixo registram a paleta neutra original; o script de validação agora verifica três tons e pode gravar resultados em um diretório separado.

Rodada de 12/12/2026, exclusivamente sobre a transição interna do MCP Developer Console. Complementa e substitui as decisões de geometria da [rodada anterior](../refinement/README.md); suas evidências históricas foram preservadas.

## Diagnóstico reproduzido

| Antes | Ajuste | Motivo |
|---|---|---|
| `largura / 14`, mínimo de 64px e teto de 240 elementos | Células de 24px no telefone e 32px no desktop, adaptáveis até 40px | O navegador apresentou células de 85px a 1440px de viewport |
| `nth-child(7n + 2)` com 14 colunas | Uma única superfície cromática | O padrão se repetia nas mesmas colunas, formando faixas verticais |
| Saída em escala 0.985 | Escala própria 0 → 1 → 0 | A saída anterior era quase exclusivamente um fade de blocos grandes |
| Altura interpolada durante a revelação | Altura conciliada sob cobertura opaca, antes da dissolução | Evita mover o recorte da malha enquanto o conteúdo reaparece |

Foram consultados AGENTS, prompt 10, índices UI/UX, tokens, componentes existentes e as skills Emil Design Engineering, Transitions.dev e Transitions Polish. O requisito explícito de escala zero aplica-se aos pixels decorativos. Nenhum padrão de modal, popover ou escala de mensagem foi transplantado para essa animação. A consulta Context7 confirmou o uso de contextos GSAP para coletar e reverter timelines criadas posteriormente.

## Geometria e orçamento

O overlay permanece absoluto **apenas sobre a região de conteúdo**. A parte visível recebe quadrados em CSS Grid com lado inteiro, sem gap, borda ou cores alternadas. Não há mais divisão da largura em 14 faixas nem aumento irrestrito das células para caber em 240 elementos.

Somente as linhas que intersectam o viewport recebem células animadas. Duas superfícies da mesma cor cobrem os trechos fora do viewport, completando a cobertura da região inteira. Essas superfícies ficam fora da área visível durante a animação; scroll do usuário conclui a transição imediatamente. Esse orçamento evita criar milhares de pixels para um histórico extenso que está fora da tela.

O teto é **2048 células transitórias**. Se necessário, o lado cresce dentro da faixa de 20–40px na referência de fonte de 16px. Em um viewport extremo que exceda o orçamento mesmo com 40px, utiliza-se troca imediata, preservando o conteúdo. As medidas em rem acompanham a fonte do usuário.

Os elementos são criados sob demanda em uma subárvore decorativa que o React deixa vazia, e removidos ao concluir ou interromper. Em repouso há **zero células**. Estado funcional, ferramentas, rascunhos, resultado e histórico permanecem no controlador React existente.

## Motion Tokens adicionais

Definidos centralmente em `src/styles/design-tokens.css`, sem alterar os valores anteriores:

| Token | Valor / papel |
|---|---|
| `--ds-pixel-duration` | Alias de `--ds-route-duration`: 600ms |
| `--ds-pixel-tile-duration` | Alias de `--ds-duration-fast`: 120ms por célula |
| `--ds-pixel-layout-ratio` | 0.2: reserva 120ms para conciliar altura |
| `--ds-pixel-scale-hidden` | 0 |
| `--ds-pixel-scale-covered` | 1 |
| `--ds-pixel-ease` | Alias do easing de entrada existente |
| `--ds-pixel-cell-min` | 1.25rem: 20px de referência |
| `--ds-pixel-cell-size` | Espaçamento 2xl: 32px de referência |
| `--ds-pixel-cell-max` | 2.5rem: 40px de referência |
| `--ds-pixel-surface` | Superfície neutra existente, compatível com os dois temas |

O telefone utiliza o espaçamento xl existente, 24px de referência. As durações derivam do total, portanto continuam coerentes com o indicador de menu de 600ms. Durações CSS em `ms` e `s` são interpretadas corretamente. Os aliases também acompanham a redução de duração global; a preferência compartilhada e a do sistema interrompem o movimento imediatamente.

## Coreografia

1. Indicador e cobertura começam juntos. Pixels entram com opacidade e escala de 0 a 1, com stagger aleatório total de 120ms e duração individual de 120ms: cobertura em 240ms.
2. Ao terminar a cobertura, um véu da **mesma cor** sela possíveis frestas subpixel. Só então o estado React é alterado.
3. Após `useLayoutEffect` confirmar a nova renderização, a altura é interpolada por 120ms sob esse véu opaco. O conteúdo permanece oculto e `inert`.
4. Com a altura final estabelecida, a geometria é reconstruída de forma imperceptível sob cobertura integral. Nenhuma célula é esticada.
5. O véu é retirado com todos os pixels ainda em escala/opacidade 1. A malha dissolve de 1 a 0, em 240ms, com nova distribuição aleatória.
6. Cleanup libera foco/interação, elimina células e restaura estilos. Total nominal: 600ms, mais o custo real do commit React.

Uma propriedade escalar por pixel é animada pela timeline GSAP e aplicada a opacidade/escala. Não há leituras de layout por célula durante a animação, promoção explícita de camadas 3D ou renderizações React por frame. Contextos por ciclo são revertidos, inclusive em interrupções e no ciclo adicional de Strict Mode.

Cliques durante a cobertura consolidam a última intenção. Durante o layout opaco, a última intenção é confirmada antes de revelar. Durante a saída, uma nova cobertura retoma os valores correntes. Teclado, redução de movimento, resize, scroll, ocultação e desmontagem têm conclusão segura.

## Validação e evidências

- `validate.cjs`: 48 verificações aprovadas, cobrindo as cinco áreas, pixels de 20–40px, uma só cor, escala/opacidade em ambas as fases, cobertura integral antes do commit, altura fixa durante a revelação, sincronização com o indicador, cleanup e preservação dos dados.
- Matriz de 1920, 1440, 1024, 390 e 320px, nos dois temas; teclado e preferências manual/do sistema exercitados.
- `edges.cjs`: 8 verificações aprovadas de histórico com 20 execuções locais reais, cobertura fora do viewport, duração, scroll, tema, navegação/retorno e células de 24px no mobile. Total desta rodada: **56 verificações aprovadas**, sem erros JavaScript nos contextos de teste.
- Na rodada principal, 592 células de 32px cobriram a parte visível do desktop; o limite de 2048 não foi ultrapassado. O histórico extenso foi coberto integralmente sem aumentar esse número.
- TypeScript, ESLint, build e `git diff --check` aprovados; ESLint sem erros e com quatro avisos preexistentes no hook de modernização. Quatro rotas estáticas preservadas. Chrome DevTools sem erros/avisos após recarga e Next.js DevTools sem erros de configuração ou runtime. Branch `dev`, diff e status final conferidos.

[Resultados e amostras](results.json), [casos complementares](edges-results.json), [script principal](validate.cjs) e [script complementar](edges.cjs).

A coreografia foi inspecionada renderizada em Chromium na velocidade nominal e **oito vezes mais lenta**, usando overrides somente no contexto isolado do teste (4800ms no total, 960ms por célula). Nenhum valor de câmera lenta foi aplicado em produção. Capturas das três fases:

- [Cobertura com pixels pequenos](slow-cover.png)
- [Cobertura integral durante o ajuste de altura](slow-covered.png)
- [Dissolução e revelação com altura fixa](slow-reveal.png)
- [Gravação da rodada, incluindo câmera lenta](pixel-dissolve.webm)

Os scripts utilizam Node, Chrome e Playwright já disponíveis, via `PLAYWRIGHT_PATH`, com a aplicação em `localhost:3000`. Nenhuma dependência foi instalada. As amostras têm custo de instrumentação e não comprovam 60fps, melhoria comparativa ou desempenho em aparelho físico. Safari, Firefox e leitores de tela reais não foram exercitados nesta rodada.

## Arquivos e escopo

Código de produção alterado somente em:

- `src/components/mcp-console/PixelGridTransition.tsx`;
- `src/app/mcp-portfolio-server/console.css`, apenas regras da malha;
- `src/styles/design-tokens.css`, apenas novos tokens com prefixo `--ds-pixel-`.

Demais interfaces, menu, dados, componentes compartilhados, tema, AmbientBackground, dependências e lockfile preservados. Índice deste produto atualizado para localizar estas evidências.

Sugestão de commit:

```text
fix(mcp-console): refina dissolução da transição em pixels

Reduz as células, uniformiza a superfície e aplica escala completa.
Concilia a altura sob cobertura opaca e preserva acessibilidade e cleanup.
```

Nenhum commit ou push realizado.
