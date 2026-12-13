# Knowledge Studio — tooltip do toggle e botão de Login

> Registro histórico. A API e a apresentação dos tooltips desta etapa foram substituídas pelo [padrão global](../../../docs/design-system/tooltips.md). As capturas e verificações abaixo permanecem como evidência da implementação anterior; o botão de Login continua preservado.

Refinamento exclusivo de dois controles, em 13/12/2026. A animação da sidebar, o modal, o fluxo demonstrativo e a Modular Assembly Transition não foram refatorados.

## Referências inspecionadas

As duas referências foram abertas no navegador e avaliadas em repouso, hover, clique e após a conclusão do movimento, antes da implementação:

- [Sign up button](https://rive.app/marketplace/13952-26368-sign-up-button/): reação da superfície e projeção do ícone após ativação.
- [Sign in Machine v1.3.2](https://rive.app/marketplace/8302-16004-sign-in-machine-v132/): seta direcional no hover e continuidade para a próxima etapa ao clicar.

Aplicação ao Studio: ícone próprio de entrada em SVG, deslocamentos pequenos e progressão coerente com o modal existente. Não foram copiados assets, runtime, paleta, autorizações ou etapas da referência. A autenticação continua sendo uma prévia explicitamente demonstrativa.

As skills Emil Design Engineering, Transitions.dev (tooltip) e Transitions Polish orientaram reversibilidade, saída sem atraso, teclado imediato e intensidade discreta. Nenhuma escala externa de tokens foi importada.

## Tooltip configurável

`Tooltip.tsx` preserva os defaults existentes. A configuração do toggle usa:

```tsx
<Tooltip
  side="top"
  align="start"
  variant="informative"
  dismissOnClick
  focusOn="focus-visible"
  disabled={resizing}
  content={collapsed ? text.expand : text.collapse}
>
  {/* botão nativo existente */}
</Tooltip>
```

| Propriedade | Default preservado | Uso no toggle |
|---|---|---|
| `side` | `bottom` | Preferência acima, com fallback quando o viewport não comporta |
| `align` | `end` | Início do botão; superfície estende-se à direita |
| `variant` | `default` | Superfície neutra, borda e sombra discretas, info esmeralda e seta |
| `dismissOnClick` | `false` | Clique dispensa imediatamente, antes do processamento do botão |
| `focusOn` | `focus` | Somente foco visível por teclado abre a dica; clique não a fixa |
| `disabled` | `false` | Suspende a dica durante a interpolação da coluna |

A variante informativa fica montada para permitir saída por opacidade/deslocamento. Quando fechada, tem `aria-hidden`, visibilidade oculta e nenhuma associação descritiva ativa. A entrada usa `--ds-duration-fast` (120ms), a curva compartilhada e deslocamento `--ds-space-xs` (4px), com 120ms de intenção no hover. A saída não tem atraso. Clique, suspensão, Escape, teclado e movimento reduzido dispensam os trechos decorativos imediatamente, conforme o contexto.

O componente mantém a superfície hoverable e conserva Escape, foco e `aria-describedby`. O ajuste geométrico considera alinhamento, dimensões reais, limites horizontais e espaço acima/abaixo. ResizeObserver e listeners são removidos quando a dica fecha ou o componente desmonta. `--ds-tooltip-arrow-x` é somente uma coordenada geométrica calculada, não um novo token de identidade.

`StudioSidebar` observa `transitionrun/end/cancel` da coluna existente. Não depende de um timer estimado e não altera duração, largura, labels ou indicador. Após um clique, a dica fica dispensada; um novo hover ou novo foco por teclado consulta o texto atualizado. Entradas de ponteiro durante a mudança de largura são ignoradas.

Tooltips do catálogo, Portfolio AI e MCP conservam a variante, foco e descarte originais. O teste de regressão do MCP confirma que o clique de cópia ainda mantém seu feedback no tooltip padrão.

## Login pill e ícone de entrada

`SessionControls` oferece `animatedLogin`, optativo e ativado somente pelo Knowledge Studio. O botão continua sendo nativo, com texto “Login”, alvo mínimo existente, ícone decorativo e `aria-haspopup="dialog"`. Não altera Logout ou a apresentação da sessão.

- Formato pill, cores de ação e elevação existentes.
- Hover em ponteiro fino: avanço de 4px do conjunto do ícone; foco por teclado usa o anel visível sem deslocamento decorativo; active reutiliza `--ds-motion-press-scale`.
- Clique: GSAP move a seta 8px e reduz sua opacidade por 120ms, recoloca-a do outro lado e retorna por 160ms. A moldura do ícone permanece estável. A curva é `--ds-motion-enter-ease`.
- `onLogin` é chamado no mesmo evento, sem esperar a timeline. O movimento se sobrepõe à abertura existente do modal; não existe estado de autenticação, confirmação ou loading novo.
- Interrupção mata a timeline anterior; finalização remove transform/opacidade, inclusive atributos do SVG. `contextSafe`, `useGSAP` e a subscrição compartilhada tratam cleanup, troca de sessão e redução de movimento.
- Teclado e preferências de movimento reduzido pulam a coreografia. Em touch, o hover decorativo não se aplica.

Todos os parâmetros visuais e temporais derivam dos Design/Motion Tokens existentes. `design-tokens.css`, `globals.css`, o CSS da sidebar e o código do modal permanecem sem diff.

## Validação

| Verificação | Resultado |
|---|---|
| [Roteiro específico](evidence/validation.json) | **89 verificações aprovadas**, zero erros JavaScript |
| [Consulta pública e acesso demonstrativo](evidence/access/validation.json) | **203 verificações aprovadas**, zero erros JavaScript ou requisições de autenticação/mutação |
| Matriz | Light/dark; desktop 1440px, tablet 768px, mobile 390/320px e contexto touch 390×844 |
| Tooltip | Geometria, neutralidade, seta, hover da superfície, saída, clique imediato, novo texto, cliques consecutivos, foco, Escape e limites do viewport |
| Login | Pill, SVG decorativo, sobreposição temporal com o modal, cleanup, clique duplo, teclado, touch, foco restaurado e ausência de overflow |
| Preferências | Redução manual e do sistema desativam os movimentos decorativos |
| Padrão compartilhado | Tooltip padrão do MCP preserva estilo, feedback de cópia e Escape; Clipboard foi substituído apenas no contexto de teste |
| `yarn tsc --noEmit` | Aprovado |
| `yarn eslint .` | Zero erros; quatro avisos preexistentes no hook de Modernize |
| `yarn build` | Aprovado; quatro rotas estáticas |
| Diagnóstico no navegador | Chrome DevTools confirmou associação descritiva, posição e descarte por clique; console e Next.js DevTools sem erros |
| `git diff --check` | Aprovado; branch `dev` |

Capturas: [tooltip light](evidence/tooltip-light-expanded.png), [tooltip dark](evidence/tooltip-dark-expanded.png), [estado compacto](evidence/tooltip-dark-collapsed.png) e [Login mobile touch](evidence/login-dark-touch.png). Gravação: [dois controles nos dois temas](evidence/tooltip-login-light-dark.webm). O badge do Next.js, quando visível, pertence ao ambiente de desenvolvimento.

Roteiros usam o Playwright já disponível no ambiente via `PLAYWRIGHT_PATH`; não houve instalação. Evidências anteriores permanecem intactas. Testes em Chrome não substituem homologação com leitores de tela e dispositivos físicos. A demonstração não estabelece proteção de autenticação real.

## Arquivos

Produção: `src/components/Tooltip.tsx`, novo `src/components/tooltip.css`, `src/components/knowledge-studio/StudioSidebar.tsx`, ativação em `KnowledgeStudio.tsx`, `src/components/access/SessionControls.tsx` e `access.css`. Documentação, roteiros e evidências estão nesta pasta. Sem mudanças em outras interfaces, dependências, lockfile ou tokens globais.

Sugestão de commit: `refactor(knowledge-studio): refina tooltip da sidebar e botão de login`.
