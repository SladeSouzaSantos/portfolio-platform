# Tooltips globais — implementação e validação

Refinamento de 13/12/2026, restrito aos tooltips. [Padrão canônico do Design System](../../../docs/design-system/tooltips.md).

## Diagnóstico e solução

O tooltip anterior permanecia dentro da árvore visual da âncora. Opacidade, transformações, recorte e stacking contexts da sidebar podiam afetar a superfície e sua sobreposição. Também havia dicas nativas de `title`, variantes locais e posicionamento lateral definido por override CSS do Studio.

O componente compartilhado passa a usar React Portal em um host por documento/dialog e Popover manual na top layer. O fallback usa a mesma superfície e o token `--ds-layer-tooltip`. As variáveis computadas do módulo são transferidas para o Portal, incluindo a família tipográfica resolvida. Scroll, resize, VisualViewport, tamanho do conteúdo e zoom recalculam a posição; movimentos de layout descartam dicas desatualizadas.

Todos os consumidores usam uma superfície neutra opaca, borda, sombra, seta e ícone informativo na cor primária. O toggle do Studio prefere topo/início; seu rail recolhido prefere direita. Itens com rótulos visíveis não recebem dicas redundantes. Foram removidos `title` nativos dos controles migrados e dos nomes de ferramentas já legíveis.

Hover e foco de teclado abrem a dica; clique, Escape, perda de foco e transições de layout a descartam. O foco original é preservado. O padrão utiliza os tokens existentes de 120ms/4px, reverte saídas interrompidas e respeita a preferência compartilhada de movimento reduzido. Não houve alteração nas timelines de navegação, Login, montagem modular ou Pixel Grid.

## Validação automatizada

| Bateria | Resultado | Evidência |
|---|---|---|
| Quatro rotas, temas efetivos, desktop/tablet/mobile, semântica, teclado, top layer, clipping/opacity, scroll, zoom de texto, cópia, movimento reduzido, fallback e cleanup | 298 verificações aprovadas; zero erros JavaScript | [validation.json](evidence/validation.json) |
| Seletor compacto MCP, rótulo atualizado após clique, dois dialogs, contraste de ícones e zoom visual 200% | 23 verificações aprovadas; zero erros JavaScript | [viewport-validation.json](evidence/viewport-validation.json) |
| Regressão de consulta pública/acesso administrativo demonstrativo, Login/Logout, loading/erros, preservação de registros e montagem | 203 verificações aprovadas; zero erros JavaScript/requisições de autenticação | [access/validation.json](evidence/access/validation.json) |

Contraste mínimo medido: **13,98:1 no texto** e **5,36:1 nos ícones**. Foram avaliadas larguras de 320, 390, 768 e 1440px. O zoom de texto altera o tamanho raiz para 200%; o zoom visual utiliza a emulação de escala de página do Chrome a 2x, com verificação dos limites de `VisualViewport`.

As baterias usam Chrome com Playwright já disponível no ambiente, sem instalar pacotes. Dicas que devem desaparecer durante uma inicialização/transição de layout são verificadas por um novo hover após a estabilização. A preparação da bateria aguarda essas animações; não há atraso correspondente na implementação. Cada cenário tem uma asserção do tema efetivamente renderizado.

O Chrome DevTools confirmou `role="tooltip"`, `aria-describedby`, foco visível, Popover aberto, host compartilhado e cores computadas no Studio. Console sem warnings/erros. Next.js DevTools confirmou as quatro rotas e ausência de erros de configuração/runtime.

Validações técnicas: `yarn tsc --noEmit`, `yarn eslint .`, `yarn build` e `git diff --check` aprovados. O ESLint retorna zero erros e quatro avisos preexistentes de variáveis não utilizadas em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`. O build gerou as quatro rotas estáticas e a página padrão de não encontrado, sem alterar dependências. Branch de trabalho: `dev`; nenhum arquivo foi preparado para commit.

## Evidências visuais

- [Studio claro, topo/início](evidence/studio-light-top.png) e [escuro](evidence/studio-dark-top.png).
- [Rail claro](evidence/rail-light.png) e [escuro](evidence/rail-dark.png).
- [Recorte/opacidade/stacking claro](evidence/stacking-light.png) e [escuro](evidence/stacking-dark.png). O retângulo contrastante e a opacidade da sidebar são fixtures de teste que reproduzem a causa original, não estilos do produto.
- [Dialog nativo claro](evidence/dialog-light.png) e [escuro](evidence/dialog-dark.png).
- [Home mobile clara](evidence/home-light-320.png) e [escura](evidence/home-dark-320.png).
- [MCP mobile claro](evidence/mcp-light-390.png) e [escuro](evidence/mcp-dark-390.png).
- [Zoom visual claro](evidence/zoom-light-200.png) e [escuro](evidence/zoom-dark-200.png).
- [Gravação desktop](evidence/tooltips-desktop.webm) e [mobile](evidence/tooltips-mobile.webm), com ambos os temas.

As demais capturas em `evidence/` documentam Home, Portfolio AI e MCP em desktop e controles de Header nas três larguras menores. Gravações e capturas foram feitas no servidor de desenvolvimento; o indicador do Next.js pode aparecer.

## Reprodução

Com `yarn dev` na porta 3000 e Playwright disponível no ambiente:

```powershell
$env:PLAYWRIGHT_PATH = '<caminho existente>/playwright/index.js'
node ui-ux/prototypes/portfolio-platform/tooltips/validate.cjs
node ui-ux/prototypes/portfolio-platform/tooltips/validate-viewport.cjs
```

Não executar `yarn build` simultaneamente às baterias no servidor de desenvolvimento. A regressão de acesso reutiliza `ui-ux/prototypes/portfolio-knowledge-service/public-admin/validate.cjs`, direcionando sua saída para esta pasta, sem modificar suas evidências históricas.

## Limites

Não houve sessão manual com leitores de tela físicos nem teste em dispositivos físicos/Safari/Firefox. Sem suporte a Popover, o Portal e o z-index corrigem os stacking contexts do produto, mas não garantem ultrapassar uma top layer ou o recorte de um dialog em engines legadas. As verificações de foco, semântica, teclado e contraste não constituem uma certificação integral WCAG.

Nenhuma dependência, integração, funcionalidade de autenticação ou interface aprovada foi redesenhada. O registro anterior de tooltip/Login do Studio foi preservado e marcado como histórico.

Sugestão de commit: `refactor(ui): padroniza tooltips e camada compartilhada de overlays`.
