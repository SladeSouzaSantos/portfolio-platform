# Tooltips compartilhados

Padrão implementado em `src/components/Tooltip.tsx`, com apresentação em `src/components/tooltip.css` e camada de overlays em `src/lib/overlay-layer.ts`. Aplicável à Home e aos três produtos. Substitui as variantes locais e dicas nativas de `title` dos controles inventariados.

## Aparência e movimento

- Superfície sólida `--ds-surface`, texto `--ds-foreground`, borda `--ds-border`, raio `--ds-radius-lg` e sombra `--ds-shadow-raised`.
- Ícone informativo circular em `--ds-primary`, sem preenchimento integral na cor de marca. Seta com a mesma superfície neutra.
- Tipografia sans, tamanho caption e espaçamentos existentes. O Portal transfere os valores computados de `--ds-*`, direção e esquema de cor da âncora, preservando o escopo do módulo e as fontes resolvidas por Next.js.
- Entrada e saída com GSAP: `--ds-duration-fast` (120ms), deslocamento `--ds-space-xs` (4px) e `--ds-motion-enter-ease`. Reentrada durante a saída reverte a partir do estado atual. Não há atraso de saída.
- Teclado e movimento reduzido usam apresentação imediata. São respeitadas a configuração compartilhada e a preferência do sistema; não há outra fonte de preferência local.

## API

```tsx
<Tooltip content={textoLocalizado} side="top" align="start" disabled={layoutEmTransicao}>
  <button type="button" aria-label={nomeLocalizado}>…</button>
</Tooltip>
```

| Propriedade | Contrato |
|---|---|
| `content` | Texto curto, localizado e não interativo |
| `children` | Um controle que aceite `aria-describedby`; preservar seu nome acessível |
| `side` | Preferência `top` (padrão), `right`, `bottom` ou `left` |
| `align` | `center` (padrão), `start` ou `end` |
| `disabled` | Suspende a dica, inclusive durante a reorganização do layout |
| `media` | Media query opcional: só apresenta a dica quando o controle compacto precisa dela |
| `className` | Classes da âncora para integração responsiva; não altera a superfície |

Não criar variantes de cor por produto, tooltips de erro interativos ou controles focáveis dentro da dica. Não acrescentar dicas a botões com identificação visual suficiente. `aria-label` continua sendo a identificação do controle, independentemente da dica.

## Camada e posicionamento

Uma camada compartilhada é criada sob `body`, ou dentro do `dialog[open]` que contém a âncora. React Portal elimina herança de opacidade, recorte e stacking contexts dos cards e sidebars. O Popover manual nativo coloca a superfície na top layer, inclusive acima do recorte de dialogs modais, sem abrir outro modal nem transferir o foco.

Em ambientes sem Popover, o mesmo Portal utiliza `--ds-layer-tooltip: 100`. Esse token é uma ordem de camada, não um valor visual. O fallback funciona dentro do proprietário do overlay; não pode prometer a superação de uma top layer ou de recortes de dialog em navegadores que não a disponibilizam.

As dimensões são medidas no DOM. `side` é uma preferência: há inversão e ajuste nos quatro limites, com margem e ponte de ponteiro baseadas em `--ds-space-sm`. `VisualViewport`, scroll, resize, mudança de tamanho da âncora e ampliação de texto recalculam a posição. A área da ponte permite mover o cursor do controle para a superfície sem fechar a dica.

## Interação e acessibilidade

- Hover com ponteiro fino e foco de teclado (`:focus-visible`) apresentam a dica. Touch não produz hover persistente.
- `role="tooltip"`, identificador estável e `aria-describedby` associado somente enquanto aberta. Descrições existentes do controle são preservadas.
- Escape, clique e perda de foco descartam imediatamente; saída do cursor anima a ocultação. Não há `blur()` artificial. Escape da dica não fecha também um dialog nativo na mesma tecla.
- Após uma ação, a dica não reabre pelo foco decorrente do clique. Um novo hover ou foco de teclado permite apresentar o texto atualizado.
- Uma dica por vez. Abertura de outro overlay, indisponibilidade da âncora, transições nativas entre páginas e movimentos de layout descartam a dica. Durante montagem modular e recolhimento da sidebar, `disabled` evita reapresentação prematura.
- O componente não captura foco nem intercepta a ação original do controle. Cliques dentro da superfície não propagam ações ao componente de origem do Portal.
- Tweens, listeners, observers, assinatura de movimento e RAF são encerrados ao ocultar/desmontar. Apenas um host vazio reutilizável permanece por proprietário; não existe loop de medição com a dica fechada.

## Aplicação

| Área | Controles |
|---|---|
| Header / Home | Preferências de aparência e navegação compacta, suspensos enquanto seus painéis estão abertos |
| Portfolio AI | Cópia da resposta; feedback textual e live region existentes preservados |
| MCP Console | Cópia de JSON e seletor de catálogo somente quando compacto; nomes completos de ferramentas dispensam `title` redundante |
| Knowledge Studio | Toggle acima/alinhado ao início; rail recolhido à direita; dicas dos itens suspensas no modo expandido e no menu mobile |

## Evidências e limites

Consulte [validação e capturas](../../prototypes/portfolio-platform/tooltips/README.md). A automação cobre semântica, associação, foco, Escape, contraste calculado, top layer, Portal em dialog nativo, fallback, temas, scroll, zoom, responsividade e regressão dos fluxos de cópia/acesso demonstrativo. Não substitui uma sessão manual com leitores de tela físicos.

Referências técnicas: [React Portal](https://react.dev/reference/react-dom/createPortal), [Popover manual](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/showPopover), [VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport). O padrão utiliza o Motion System local e as skills Emil Design Engineering, Transitions.dev e Transitions Polish, sem dependências adicionais.
