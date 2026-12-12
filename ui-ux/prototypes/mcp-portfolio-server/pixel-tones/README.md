# Pixel Grid Transition — três tonalidades

Refinamento exclusivamente cromático da [dissolução aprovada](../pixel-dissolve/README.md). Geometria, tempos, stagger, escala, easing, coreografia, limites de renderização e acessibilidade foram preservados.

## Paleta e continuidade

Três tokens foram adicionados no escopo `[data-module="mcp-console"]` da folha centralizada:

| Token | Composição |
|---|---|
| `--ds-pixel-tone-neutral` | Superfície neutra existente |
| `--ds-pixel-tone-soft` | 8% do ciano MCP + 92% da superfície |
| `--ds-pixel-tone-accent` | 16% do ciano MCP + 84% da superfície |

As misturas usam `color-mix(in srgb, ...)` e os tokens existentes, resolvidos no wrapper do módulo. Assim, acompanham os valores locais de superfície e ciano nos temas claro/escuro, sem novas cores absolutas ou mudanças nas outras identidades.

As tonalidades são distribuídas em bolsas de 24 posições, com oito ocorrências de cada tom, embaralhadas por Fisher–Yates. As bolsas não se alinham às linhas ou colunas. Não são usados `nth-child`, alternância por coluna ou um ciclo visual de três cores.

Cada bolsa fica em cache durante o ciclo. A identidade cromática é derivada da coordenada absoluta da célula, portanto as mesmas posições mantêm o tom quando a malha é reconstruída para a revelação. Interromper e retomar uma cobertura mantém esse cache; o cleanup o elimina. Uma nova transição pode gerar outra distribuição equilibrada.

O véu neutro continua selando a cobertura, agora **atrás dos pixels**, para não apagar suas tonalidades no commit/layout. Não há interpolação de cor, sorteio por frame ou alteração cromática programada entre entrada e saída. Uma escolha intencional de tema continua atualizando as cores pelos mecanismos compartilhados existentes.

O orçamento de 2048 células, criação sob demanda, zero células em repouso, `paint` por opacidade/escala, timelines e listeners permanecem iguais. A atribuição de tonalidade ocorre apenas ao criar a célula; não há novos elementos ou leituras de layout por frame.

## Verificações

- O teste anterior de cor única foi substituído pelo de três tonalidades, preservando todas as outras verificações de `pixel-dissolve/validate.cjs`.
- **48 verificações existentes aprovadas:** cinco áreas, geometria, cobertura integral, escala/opacidade, altura, indicador, cliques rápidos, estados React, cleanup, teclado e movimento reduzido.
- **20 verificações cromáticas aprovadas:** três tons equilibrados, estabilidade por coordenada entre cobertura/layout/revelação, ausência de alinhamento por linhas/colunas, véu atrás dos pixels e cleanup. Desktop 1440px e mobile 390px, nos dois temas.
- Total desta rodada: **68 verificações aprovadas**, sem erros JavaScript nos contextos de teste.
- TypeScript e ESLint aprovados; quatro avisos preexistentes do ESLint no hook de modernização, sem erros.
- `yarn build` e `git diff --check` aprovados. As quatro rotas estáticas foram preservadas; diff e status final conferidos.

O teste cromático verifica correlação com a célula adjacente, a linha seguinte e a segunda linha; não apresenta essa amostragem como prova matemática de ausência de qualquer agrupamento casual. Grupos ocasionais da mesma tonalidade são esperados em uma distribuição aleatória.

As quatro combinações foram inspecionadas visualmente, incluindo cobertura integral e revelação, em câmera lenta apenas no contexto do teste. Não foram alterados os tokens de duração de produção. A validação de navegador foi realizada em Chromium; não houve nova medição comparativa de FPS ou heap.

## Evidências e reprodução

- [Cobertura integral — claro](1440-light-covered.png), [escuro](1440-dark-covered.png)
- [Revelação — mobile escuro](390-dark-reveal.png), [mobile claro](390-light-reveal.png)
- [Resultados existentes](results.json), [resultados cromáticos](colors-results.json)
- [Gravação](pixel-dissolve.webm), [teste cromático](colors.cjs)

O script existente aceita `MCP_PIXEL_EVIDENCE_DIR` para salvar os novos resultados neste diretório, preservando as evidências da rodada anterior. Os scripts usam o Playwright já disponível via `PLAYWRIGHT_PATH`, Node, Chrome e servidor em `localhost:3000`; nenhuma dependência foi instalada. Não executar build simultaneamente aos testes de navegador.

Código de produção alterado somente em `PixelGridTransition.tsx`, nas regras de cor/camada da malha em `console.css` e nos três tokens cromáticos em `design-tokens.css`. Demais interfaces intactas.

Sugestão de commit:

```text
style(mcp-console): harmoniza as tonalidades da transição em pixels
```

Nenhum commit ou push realizado.
