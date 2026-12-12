# Pixel Grid Transition — saída progressiva

Refinamento restrito à duração/easing da saída dos pixels, preservando a [geometria aprovada](../pixel-dissolve/README.md) e as [três tonalidades](../pixel-tones/README.md).

## Configuração temporal independente

`PixelGridTransition.tsx` separa `coverTiming()` de `revealTiming()`. A cobertura continua com 120ms por célula e 120ms de stagger aleatório; a conciliação de altura permanece em 120ms sob cobertura opaca.

| Fase | Antes | Agora |
|---|---|---|
| Cobertura | 240ms | 240ms |
| Conciliação de altura | 120ms | 120ms |
| Revelação: duração individual | 120ms | 180ms |
| Revelação: stagger aleatório total | 120ms | 360ms |
| Revelação completa | 240ms | 540ms |
| Transição local completa, sem custo do commit React | 600ms | 900ms |

Novos Motion Tokens específicos na folha centralizada:

- `--ds-pixel-reveal-tile-duration: 180ms`;
- `--ds-pixel-reveal-stagger-duration: 360ms`;
- `--ds-pixel-reveal-ease: var(--ds-ease-standard)`.

O easing de saída usa a curva suave já existente, via `CustomEase`, com aceleração/desaceleração progressiva. A cobertura e o layout continuam usando o easing anterior. Os novos tokens de duração são zerados nas preferências de movimento reduzido, além do mecanismo de interrupção JavaScript existente.

`--ds-pixel-duration` permanece com seu valor anterior como base do cálculo de cobertura/layout. Não representa mais a duração de todas as fases juntas. Não foram modificados os tempos globais, as transições entre rotas ou o indicador do menu: ele mantém 600ms e começa junto da cobertura; apenas a dissolução dos pixels tem uma saída mais longa.

Geometria, orçamento de elementos, três cores, distribuição por coordenada, escalas, opacidade, `paint`, estados React, cleanup e acessibilidade não foram alterados. Nenhum CSS de layout, componente compartilhado, dado ou dependência foi modificado.

## Verificações

- **48 verificações existentes aprovadas** em `pixel-dissolve/validate.cjs`.
- **12 verificações de casos complementares aprovadas** em `pixel-dissolve/edges.cjs`. A expectativa temporal mudou para aproximadamente 900ms; quatro verificações adicionais medem cobertura, layout, revelação e coexistência de pixels ocultos/parciais/visíveis.
- **20 verificações cromáticas aprovadas** em `pixel-tones/colors.cjs`, nos dois temas, em desktop e mobile.
- Total: **80 verificações aprovadas**, sem erros JavaScript nos contextos de teste.
- TypeScript e ESLint aprovados; quatro avisos preexistentes no hook de modernização, sem erros.
- Build e `git diff --check` aprovados; as quatro rotas estáticas permanecem disponíveis. Next.js DevTools sem erros de configuração ou runtime após recarga.

No histórico com 20 execuções locais, a amostra registrou aproximadamente 232ms até a cobertura completa, 116ms de layout e 911ms até o término. Os tempos observados por MutationObserver incluem agendamento e custo da instrumentação; os valores configurados da revelação são 180 + 360 = 540ms. Na amostra intermediária da saída, havia **208 pixels ocultos, 277 parcialmente visíveis e 107 ainda visíveis**, confirmando a dissolução alternada solicitada.

As capturas e a gravação foram inspecionadas em Chromium, na velocidade nominal e em câmera lenta nos contextos de teste. Os overrides de câmera lenta agora multiplicam também os novos tokens de saída, preservando a proporção de cada fase. Não há overrides lentos em produção.

## Evidências

- [Resultados principais](results.json), [tempos e coexistência dos estados](edges-results.json), [paleta e continuidade](colors-results.json)
- [Saída inicial — claro](1440-light-reveal.png), [escuro](1440-dark-reveal.png)
- [Saída inicial — mobile claro](390-light-reveal.png), [escuro](390-dark-reveal.png)
- [Gravação da rodada](pixel-dissolve.webm)

Os scripts existentes aceitam `MCP_PIXEL_EVIDENCE_DIR` para preservar as evidências anteriores. Utilizam Playwright, Chrome e Node já disponíveis, via `PLAYWRIGHT_PATH`, com o servidor em `localhost:3000`. Não instalar dependências nem executar build durante os testes de navegador.

Esta rodada não inclui Safari, Firefox, aparelho físico, leitor de tela real ou medição comparativa de FPS/heap.

Código de produção alterado somente em `src/components/mcp-console/PixelGridTransition.tsx` e `src/styles/design-tokens.css`. As demais alterações são testes e documentação desta transição.

Sugestão de commit:

```text
fix(mcp-console): suaviza a saída dos pixels na transição
```

Nenhum commit ou push realizado.
