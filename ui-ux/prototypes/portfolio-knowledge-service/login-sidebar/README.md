# Knowledge Studio — acabamento do Login e da sidebar

Refinamento pontual de 13/12/2026. Mantém consulta pública, administração demonstrativa, identidade esmeralda, tema, preferências e Modular Assembly Transition. Não introduz dependências, autenticação, contratos ou alterações nas outras páginas.

## Antes e depois

| Antes | Depois | Finalidade |
|---|---|---|
| Fechamento textual ocupando o cabeçalho | Ícone X com alvo mínimo, nome “Fechar: Acesso administrativo”, hover, active e foco visível | Cabeçalho mais leve, mantendo identificação por leitores de tela |
| Mostrar senha como botão externo | Ícone de olho dentro do campo, com padding reservado e nome/estado dinâmicos | Uma superfície de entrada única, sem sobreposição de texto ou controle |
| Botão principal retangular | Ação principal pill, com altura e raio dos tokens | Composição mais acolhedora, preservando marca e contraste |
| Entrada apenas por opacidade e fechamento imediato | Opacidade e deslocamento curto na entrada/saída | Continuidade ao abrir e dispensar o Login |
| Coluna da sidebar trocava imediatamente; labels usavam `display:none` | Interpolação da coluna e dos paddings, com fade/slide dos labels | Reorganização contínua sem quebra de linha durante o movimento |
| Dicas sob os ícones podiam cobrir a próxima ação | Dicas laterais na versão compacta desktop | Navegação adjacente livre e dicas ainda hoverable |

A [referência Rive fornecida](https://rive.app/marketplace/20841-39194-create-password/) foi inspecionada no navegador. Foram aproveitadas a suavidade da composição, as superfícies arredondadas e a integração do controle de senha. Nenhum asset, runtime Rive, paleta, ilustração ou interface foi copiado.

## Modal

`AccessDialog` recebe a variante optativa `login`. Os diálogos de operações administrativas mantêm sua apresentação e fechamento anteriores. A fase `isClosing` e o callback `onExited` coordenam X, retorno à consulta pública, entrada administrativa e conclusão do loading pelo mesmo ciclo declarativo. A ação pendente fica em uma ref acessada por eventos/efeitos, sem leitura durante o render. O diálogo permanece montado e modal durante a saída; depois, aplica o callback e restaura o foco nativo.

A senha é limpa imediatamente ao solicitar a saída, inclusive se estiver visível. Continua fora de estado React, armazenamento, callbacks e requisições. O aviso de demonstração continua associado ao diálogo por `aria-describedby`. Identificação, senha, erros e cenários permanecem os existentes.

Entrada GSAP por `--ds-duration-slow` (**200ms**), de opacidade zero e deslocamento `--ds-space-sm` (**8px**) até a posição final. Saída por `--ds-duration-fast` (**120ms**), com deslocamento menor `--ds-space-xs` (**4px**). Não se acrescentou escala arbitrária nem token de outro efeito. A curva é `--ds-motion-enter-ease`; o backdrop acompanha as fases por CSS, com fallback discreto em navegadores sem `@starting-style`.

Escape e operações por teclado concluem imediatamente. Interação durante a entrada finaliza o tween antes da operação; fechamento repetido não duplica callbacks. Alterar a preferência para reduzir movimento termina o movimento pendente. `contextSafe`, cleanup do `useGSAP`, listeners e subscrição preservam a desmontagem segura. O padrão segue a [documentação oficial de React/GSAP](https://gsap.com/resources/React/) e o guia instalado do Next.js. Context7 não estava exposto entre as ferramentas disponíveis nesta execução.

## Sidebar

A largura visual é a primeira coluna do grid existente: **240px → 64px**, interpolada por **200ms**, usando os tokens já instalados. Labels preservam sua largura de composição para não mudar de linha ao recolher, enquanto opacidade, translate e visibilidade coordenam sua saída/entrada. A saída usa 120ms; a entrada usa 160ms após um intervalo de 120ms que acompanha a abertura da coluna. Não há stagger longo nem animação por célula.

Os dois aliases locais `--ds-studio-sidebar-expanded-width` e `--ds-studio-sidebar-label-width` somente compõem os espaçamentos existentes; nenhum valor global foi modificado. Os ícones continuam alinhados e o indicador GSAP acompanha os bounds reais por seu ResizeObserver existente. O botão informa `aria-expanded`, `aria-controls` e o nome correspondente; seu ícone gira discretamente e mantém o feedback de pressão compartilhado.

Transições CSS são reversíveis a partir do progresso corrente. Teclado altera o layout imediatamente; preferências do sistema e da plataforma zeram o movimento. Em tablet/mobile, o disclosure existente permanece, com labels completos, inclusive após redimensionar uma sidebar que estava compacta em desktop. As dicas laterais só se aplicam ao rail desktop; não se altera o `Tooltip` compartilhado. A interpolação de largura exige layout durante esses 200ms; é uma escolha restrita a essa interação ocasional, sem leituras de layout adicionais em um loop JavaScript.

As skills Emil Design Engineering, Transitions.dev e Transitions Polish orientaram assimetria entre abertura/fechamento, reversibilidade, intensidade pequena e resposta imediata ao teclado. A escala de tokens das skills não foi importada para o projeto.

## Verificações e evidências

Roteiros usam o Playwright já disponível via `PLAYWRIGHT_PATH`. Saídas anteriores permanecem preservadas; os roteiros gerais passaram a aguardar o fechamento efetivo do Login, mantendo suas demais verificações.

| Execução | Resultado |
|---|---|
| [Refinamento](evidence/validation.json) | **91 verificações aprovadas**, zero erros JavaScript |
| [Consulta e acesso demonstrativo](evidence/access/validation.json) | **203 verificações aprovadas**, zero erros JavaScript ou requisições de autenticação/mutação |
| [Regressão geral](evidence/regression/validation.json) | **145 verificações aprovadas**, zero erros JavaScript; demais rotas preservadas |
| Matriz | Light/dark; desktop 1440px, tablet 768px e mobile 390/320px |
| Interação | X, Escape, mostrar/ocultar por teclado, limpeza da senha, foco restaurado, reversões rápidas, labels, alinhamento, indicador, navegação compacta e mobile |
| Movimento | Amostras por frame confirmam larguras/opacidades intermediárias e ausência de saltos verticais dos ícones/overflow; redução manual e do sistema verificadas |

Capturas: [Login light desktop](evidence/login-light-1440.png), [Login dark mobile](evidence/login-dark-390.png) e [sidebar compacta dark](evidence/sidebar-dark-collapsed.png). Gravação: [Login e sidebar nos dois temas](evidence/login-sidebar-light-dark.webm). As capturas mantêm estados de foco intencionalmente visíveis. O badge de compilação, quando presente, pertence ao servidor de desenvolvimento.

| Check técnico final | Resultado |
|---|---|
| `yarn tsc --noEmit` | Aprovado |
| `yarn eslint .` | Zero erros; quatro avisos preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` |
| `yarn build` | Aprovado; quatro rotas estáticas |
| `git diff --check` | Aprovado; branch `dev` |

O lint intermediário identificou a necessidade de separar a fase de fechamento da renderização do conteúdo. A versão final usa `isClosing`/`onExited`, sem supressões; tipagem, lint e testes afetados foram repetidos e aprovados. Chrome DevTools confirmou nomes e associações do diálogo; Next.js DevTools não apontou erros de configuração/runtime na sessão inspecionada. `git diff --stat`, `git status --short` e a ausência de diff nas interfaces preservadas foram conferidos. Nenhum commit ou push foi executado.

## Arquivos e limites

Produção: `src/components/access/{AccessDialog.tsx,AuthenticationPreview.tsx,access.css}`, `src/components/knowledge-studio/StudioSidebar.tsx` e `src/app/portfolio-knowledge-service/studio.css`. Foram adaptados dois roteiros de validação existentes, acrescentados os roteiros/evidências desta pasta e atualizado o índice dos protótipos. Não há mudanças em Design Tokens globais, `package.json`, lockfile, shared Header/Footer, Home, Portfolio AI ou MCP Console.

Autenticação continua demonstrativa. Não foi feita homologação com leitor de tela ou dispositivo físico; as verificações de acessibilidade cobrem DOM, teclado, foco e árvore acessível do Chrome. Navegadores sem suporte à interpolação do grid aplicam o layout final; a navegação não depende da animação.

Sugestão de commit: `refactor(knowledge-studio): refina login e animação da sidebar`.
