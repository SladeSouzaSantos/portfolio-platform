# MCP Developer Console — refinamento de interação e DX

Rodada de 12/12/2026, restrita a `/mcp-portfolio-server`. Evolução do [console demonstrativo](../developer-console/README.md), preservando fixtures, validação, contratos ilustrativos e histórico em memória. Não há conexão, descoberta, autenticação ou execução remota.

## Diagnóstico e decisões

| Antes | Depois | Motivo |
|---|---|---|
| Seleção estática das áreas e select nativo no telefone | Indicador ciano deslizante no desktop e painel expansível no mobile | Continuidade com a navegação compartilhada, sem modificar seus componentes |
| Troca abrupta de conteúdo | Malha local em duas fases, com commit React entre elas | Torna a mudança de contexto reconhecível |
| Três painéis empilhados em telas pequenas | Abas Ferramentas / Parâmetros / Resultado até o breakpoint desktop de três colunas | Reduz deslocamentos para trabalhar com a ferramenta |
| Cabeçalho e avisos redundantes | Identificação compacta, aviso demonstrativo único e status fora da região animada | Mantém conexão, catálogo e execução legíveis |
| Identificadores partidos em caracteres | Nomes integrais, sem quebra, com rolagem interna quando necessário | Preserva a leitura técnica |
| JSON sem referência de linhas; histórico em lista | Gutter separado do conteúdo; tabela compacta com filtros e registros empilhados no telefone | Melhora a inspeção sem alterar os dados |
| Conversão de duração assumindo sempre milissegundos | Conversão explícita de `ms` ou `s` | O CSS computado devolveu `.6s`; dividir esse valor por 1000 tornava o indicador praticamente instantâneo |

Fontes: AGENTS, briefings global/MCP, requisitos MCP, prompts 07/09/10, tokens e catálogos existentes. Skills utilizadas: `design-taste-frontend-v1`, `emil-design-eng`, `transitions-dev` e `transitions-polish`. As recomendações genéricas de novas bibliotecas, cores e movimento contínuo foram subordinadas às restrições desta tarefa. Nenhuma dependência ou token global foi alterado.

Referências inspecionadas no Chrome:

- [Rive — Remix](https://www.rive.app/marketplace/24214-45240-remix/): superfície contínua e indicador móvel. Não foram incorporados assets ou runtime Rive. A página de referência apresentou erros de recursos/autorização próprios, mas o preview visual ficou disponível.
- [Transitions.dev — Filter](https://transitions.dev/studio.html?id=c5e2RsHyTnv): superfície que cresce a partir do acionador. Reutiliza-se **o próprio `ExpandingPanelMotion` existente**, com máscara, ícone e revelação coordenados, em vez de copiar código da referência.

## Coreografia e segurança de interação

`PixelGridTransition` usa React, CSS Grid e `useGSAP`, com referências locais e timelines limitadas à região de conteúdo. Não utiliza View Transitions locais, canvas, WebGL ou cópias do DOM. Header, navegação compartilhada/interna, status, Footer e AmbientBackground ficam fora da malha.

O indicador inicia junto da cobertura. Cada metade recebe metade de `--ds-route-duration` (600ms no total); a duração de cada célula vem de `--ds-duration-normal`, e o restante da metade determina o stagger total aleatório. Escala e easing vêm dos Motion Tokens. As células mantêm superfície opaca na cobertura completa, com acentos discretos derivados da marca. Há no máximo **240 elementos**, com quadrados medidos e recorte apenas nas bordas da região. Nenhum estado React é atualizado por frame.

Quando a cobertura termina, confirma-se a última seleção solicitada. `useLayoutEffect` confirma a renderização da nova área antes da revelação. O conteúdo permanece `inert` durante a cobertura/revelação; não existem controles invisíveis focáveis. Solicitações na cobertura são consolidadas; durante a revelação, uma nova seleção retoma a cobertura a partir do estado visual corrente. Teclado, movimento reduzido, resize e ocultação do documento possuem conclusão imediata segura. Cleanup remove timelines, assinaturas, listeners e estilos transitórios, inclusive no ciclo adicional de Strict Mode.

A altura da região é reconciliada durante a revelação, evitando a troca abrupta de altura do rodapé. Essa é uma exceção localizada à preferência por transform/opacity; os quadrados animam apenas opacidade e escala. O indicador ignora notificações de ResizeObserver sem mudança geométrica, evitando interromper um deslocamento válido. Navegação por teclado posiciona o indicador imediatamente.

## Playground, JSON e histórico

- Desktop a partir do breakpoint `xl`: catálogo, parâmetros e resultado em três colunas proporcionais; Explorer mantém duas regiões.
- Abaixo desse breakpoint: abas com setas, Home/End, foco roving e painéis montados, ocultos por CSS. Rascunhos e resultado não são recriados ao alternar essas abas.
- Selecionar uma ferramenta abre Parâmetros; executar abre Resultado. O foco usa `preventScroll`. O teste valida o destino do foco; a rolagem nativa necessária para alcançar o botão continua permitida.
- Menu interno mobile: disclosure não modal, Escape, fechamento externo/por saída do foco, restauração ao acionador e reposicionamento acima/abaixo com rolagem interna em telas baixas.
- Viewer JSON: syntax highlighting textual seguro, linhas numeradas em gutter `aria-hidden`, scroll sincronizado, seleção intacta e cópia diretamente dos dados originais.
- Editor: textarea nativo, preservando JSON inválido, teclado, labels e erros. Tem numeração de linhas; não foi criado um editor com destaque sintático editável ou completamento de código.
- Árvore: `details`/`summary` nativos, expansão/recolhimento GSAP de 200ms, interrupção, teclado imediato e movimento reduzido.
- Histórico: tabela no desktop, apresentação empilhada no telefone, filtros locais por ferramenta/estado, vazio de filtro próprio, inspeção e confirmação com foco inicial em Cancelar. Os registros continuam limitados a 20, em memória; o resultado não é apagado ao limpar histórico.
- Loading: skeleton estático apenas na prévia de descoberta já existente. O cálculo das fixtures continua síncrono; nenhuma espera artificial ou conexão simulada foi acrescentada.

Seleção, parâmetros, rascunhos, cenário, resultado e registros continuam no controlador original. Filtros do catálogo/histórico pertencem às suas áreas e são reiniciados quando a área é desmontada; alternar as abas do Playground preserva os painéis montados. Não foram alterados os contratos demonstrativos.

## Arquivos

Novos componentes: `ConsoleNavigation.tsx` e `PixelGridTransition.tsx`, em `src/components/mcp-console/`.

Modificados no mesmo diretório: `DeveloperConsole.tsx`, `ConsoleMotion.tsx`, `ConsolePanels.tsx`, `JsonViewer.tsx`, `ToolCatalog.tsx` e `ToolInspector.tsx`. Também foram modificados `src/app/mcp-portfolio-server/console.css` e `src/utils/mcp-console.pt-BR.json`.

Documentação/evidências neste diretório e link no índice do produto. Home, Portfolio AI, componentes compartilhados, CSS global, tokens, dependências e lockfile permanecem intactos. Nenhum arquivo anterior de evidências foi substituído.

## Validação

- `validate.cjs`: **77 verificações aprovadas**, incluindo dez ferramentas, erros e resultados distintos, validação, cópia integral, drafts, histórico, temas, movimento reduzido, quatro rotas e ausência de requisições de negócio.
- `motion.cjs`: **48 verificações aprovadas**, incluindo cobertura antes do commit, renderização antes da revelação, sincronização do indicador, cliques em ambas as fases, foco, teclado, menu em paisagem, cinco áreas em claro/escuro e redução de movimento durante a cobertura.
- `record.cjs`: **3 verificações aprovadas**, incluindo indicador imediato por teclado, cobertura do fundo durante scroll real e saída/retorno à rota durante a cobertura.
- Total: **128 verificações locais**. Os JSON preservam os resultados e amostras; não equivalem a uma certificação de acessibilidade.
- Viewports funcionais: 1440, 1024, 768, 390 e 320px; menu em paisagem a 667×375.
- `yarn tsc --noEmit`, `yarn eslint .`, `yarn build` e `git diff --check`: aprovados. ESLint sem erros, com quatro avisos preexistentes no hook de modernização, fora do escopo. Build estático das quatro rotas preservado. Chrome DevTools sem mensagens de erro/aviso após recarga; Next.js DevTools sem erros de configuração ou runtime.

Na amostragem instrumentada da transição: último frame ativo em aproximadamente **595ms**, 29 frames ativos, intervalo mediano de 15,8ms e p95 de 23,7ms. A instrumentação consulta estilos de células e adiciona custo; o ambiente de desenvolvimento registrou 66 long tasks durante **toda** a rodada. Esses dados não comprovam 60fps, melhoria comparativa ou desempenho em aparelho físico. O limite de elementos e o cleanup foram verificados; não se mediu heap ou bundle comparativo.

As aparentes faixas horizontais do AmbientBackground **não se reproduziram durante o scroll real** nos dois temas. A região fixa permaneceu de `top: 0` a `bottom: 1000`, cobrindo o viewport, com canvas presente. Capturas de viewport no meio e no fim foram inspecionadas. As bordas de Header/Footer são limites das superfícies existentes; nenhuma alteração foi feita no fundo compartilhado.

## Evidências

- [Gravação na velocidade original](pixel-grid.webm)
- Frames extraídos da gravação, sem alterar o movimento: [cobertura em 5,20s](pixel-cover.png) e [revelação em 5,52s](pixel-reveal.png).
- [Playground desktop escuro](1440-dark-playground.png)
- [Histórico desktop claro](1440-light-history.png)
- [Playground mobile escuro](390-dark-playground.png)
- [Histórico mobile claro](390-light-history.png)
- [Fundo durante scroll — escuro](ambient-dark-middle.png), [claro](ambient-light-bottom.png)
- [Resultados funcionais](validation-results.json), [motion e amostras](motion-results.json), [gravação e navegação](record-results.json)

Scripts usam Playwright já disponível no cache, via `PLAYWRIGHT_PATH`, Chrome e Node, com o servidor em `localhost:3000`. Não instalar dependências nem rodar build simultaneamente aos testes de navegador. Os protótipos continuam excluídos da aplicação, TypeScript, ESLint e descoberta Tailwind.

## Limites e pendências

Não houve teste com Safari, Firefox, aparelho físico ou leitor de tela real. A inspeção semântica e de teclado em Chromium não substitui essa avaliação. Integração MCP, segurança de servidor, autenticação, schemas oficiais, persistência e cancelamento remoto continuam pendentes da etapa apropriada. Nenhum mecanismo visual é apresentado como proteção real.

Sugestão de commit:

```text
feat(mcp-console): refina navegação com transição em pixels

Adiciona indicador animado, menu expansível e abas responsivas.
Refina JSON e histórico preservando dados, foco e movimento reduzido.
```

Nenhum commit, merge ou push realizado.
