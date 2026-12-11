# Transições horizontais direcionais

Refinamento implementado em 11/12/2026 na branch `dev`. Escopo: transições entre as quatro rotas e, na retomada, reposicionamento do controle de pausa ambiental solicitado pelo usuário. Nenhuma dependência instalada, página redesenhada ou funcionalidade de negócio modificada. Sem commit, merge ou push automático.

## Diagnóstico reproduzido antes da correção

`reproduce.cjs` e `reproduction.json` registram a implementação anterior:

- Ao voltar do AI para a Home, o título estava em Y=272 px, passava a 280 px e retornava a 272 px. `scrollY` permanecia em zero. O salto ocorria depois da transição nativa.
- `HomeEntrance` aguardava `platform-page-presented` e então aplicava outro `fromTo` vertical de 8 px. Uma intervenção exclusivamente diagnóstica, removendo os transforms desses elementos no navegador, manteve Y=272 px durante toda a sequência. Esse CSS diagnóstico não foi aplicado à produção.
- O retorno de uma conversa extensa normalizava o scroll pelo Next.js e ainda apresentava a mesma segunda entrada. Foco e restauração de scroll não eram a causa desse salto.
- `::view-transition-old(platform-page)` estava oculto; somente o destino aparecia com fade e pequeno deslocamento.

A inspeção das primeiras capturas do novo par revelou outra origem de deslocamento vertical: `lg:-mt-ds-lg` do AI colapsava através do wrapper, alterando seu topo de 227 px para 211 px no desktop. O grupo nativo sem interpolação passava a usar essa nova origem. O contêiner agora estabelece um contexto `flow-root`, inclui um recuo de captura de `--ds-space-lg` e compensa esse recuo na margem externa. Isso contém a margem negativa, preserva as posições finais dos conteúdos e estabiliza a origem dos snapshots, sem cortar o topo do AI.

As evidências anteriores ficam em `before-home-jump.webm`, `before-*.png` e `reproduction.json`. Não executar novamente `reproduce.cjs` sobre a implementação corrigida para substituir essas evidências históricas.

## Estratégia implementada

Foi inspecionado o vídeo da [referência Awwwards fornecida](https://www.awwwards.com/inspiration/word-reveal-preloader-douglus-creative-developer). Aproveitou-se o princípio de telas adjacentes, sem copiar o preloader, composição ou recursos.

`RouteTransition` mantém a integração React/Next.js existente. Mede a largura real do participante e disponibiliza direção e largura somente durante a transição. A ordem permanece Home → Portfolio AI → MCP Portfolio Server → Portfolio Knowledge Service. Links sem `transitionTypes`, como cards e retorno ao início, usam a mesma ordem a partir da rota anterior e atual.

| Destino na navegação | Snapshot anterior | Snapshot novo |
|---|---|---|
| À direita do atual | 0 → +largura | −largura → 0 |
| À esquerda do atual | 0 → −largura | +largura → 0 |

Ambos ficam visíveis, opacos e percorrem simultaneamente a largura completa. O par recorta o deslocamento sem criar scroll horizontal. `object-fit: none` evita redimensionar o conteúdo rasterizado quando as páginas têm alturas diferentes; o grupo não interpola altura ou posição. Não há bloqueio de altura artificial nem rolagem forçada pelo código da transição. O gutter estável do scrollbar evita mudanças laterais quando a barra clássica aparece.

Tokens: `--ds-route-duration: 600ms`, `--ds-nav-duration` como alias dessa duração e `--ds-route-ease` como alias de `--ds-ease-standard`. A preferência de movimento reduzido zera a duração.

O indicador desktop usa `Element.animate` com a mesma duração, curva e `startTime` do snapshot antigo. A medição identificou que duas timelines independentes adiantavam o indicador; compartilhar o relógio nativo corrigiu essa diferença. Interrupções partem da geometria visual atual, cancelam a animação anterior e terminam na geometria do link ativo. GSAP continua na Home, no ThemeToggle e nos efeitos existentes do AI; não há duas tecnologias controlando o indicador.

`HomeEntrance` recebe `platform-page-arriving` e mantém somente o stagger de opacidade dos cards durante a chegada, limitado ao tempo disponível. Não aplica deslocamento vertical após a navegação. O evento de conclusão finaliza a apresentação; fallback e histórico não iniciam uma entrada tardia. A entrada original em um carregamento direto da Home permanece preservada.

Header, navegação, ThemeToggle e AmbientBackground continuam fora do participante `platform-page`. Seus efeitos e funcionalidades foram preservados. `NavigationLink` foi inspecionado e não precisou ser modificado. Não há interceptação de clique, espera artificial, cópia de DOM, novo roteador ou renderização React por frame.

Listeners, observadores, RAFs, animações do indicador e variáveis temporárias possuem cleanup. Guardas por revisão evitam que o término de uma transição anterior finalize a seguinte. As variáveis geométricas permanecem até a remoção dos pseudo-elementos para não alterar o último frame de uma animação com fill.

## Retomada e controle ambiental

A interrupção ocorreu após a implementação e as validações das transições, durante o fechamento da entrega. O workspace mantinha os cinco arquivos de produção modificados, os índices documentais e as evidências; não havia alterações no index do Git. O código e as evidências válidas foram preservados, sem reiniciar a implementação ou repetir a matriz completa de navegação.

Na retomada, o pedido adicional foi implementado em `Footer`, `Sidebar` e no catálogo `pt-BR.json`: o rodapé não contém mais o botão “Pausar movimento do fundo”. O mesmo `AmbientMotionToggle` fica em um disclosure HTML nativo, recolhido por padrão, com nome “Preferências de movimento”, ao lado do ThemeToggle. Um ícone discreto, alvo dos tokens e foco visível preservam a organização do topo, inclusive em 320 px. Enter/Espaço abrem e fecham a região; Tab alcança o botão de pausa. A pausa manual permanece disponível para quem não solicita movimento reduzido no sistema.

O renderer, o shader, o armazenamento da pausa, `AmbientBackground`, `ThemeToggle` e a implementação da revelação de tema não foram modificados. A pausa continua persistida e o modo reduzido mantém o fundo estático e o controle desabilitado. O painel usa os tokens existentes e não acrescenta componente React, dependência ou mecanismo de animação.

`preferences.cjs`, `preferences-results.json` e as capturas `preferences-*.png` registram a validação específica da retomada: ausência do botão no rodapé, teclado e foco, pausa/retomada persistidas, tema com revelação nativa, mesma instância de canvas entre rotas, Home sem salto e painel dentro do viewport em 1440, 768, 390 e 320 px. As evidências anteriores de coreografia continuam válidas; a gravação e as capturas `midpoint-*` antecedem apenas o reposicionamento desse controle.

## Validações e evidências

Ambiente: Windows, Chrome instalado, Playwright já disponível no cache de ferramentas, Next.js 16.5.1, React 19.3.1, Tailwind CSS 4.3.3. Nenhuma dependência de teste foi acrescentada ao projeto. Build e navegação foram executados em momentos separados.

| Validação | Resultado |
|---|---|
| `yarn tsc --noEmit` | Aprovado |
| `yarn eslint .` | Zero erros; quatro avisos preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` |
| `yarn build` | Aprovado; quatro rotas estáticas e página de erro geradas |
| `git diff --check` | Aprovado |
| Matriz de navegação | 55 verificações; 30 trajetos amostrados, incluindo os 12 pares ordenados de rotas |
| Dois snapshots e direção | Visibilidade, duração e extremos ±largura medidos, incluindo links sem tipo explícito |
| Responsividade e temas | Desktop 1440 px, tablet 768 px e mobile 390 px; claro e escuro |
| Home após navegação | Título estável; sem a sequência vertical 272 → 280 → 272 |
| Indicador e páginas | Mesmo relógio, curva e duração; medidas por frame em `geometry-results.json` |
| Região compartilhada | Header estável e mesma instância de canvas; sem overflow horizontal real |
| Interrupções | Cliques no mesmo lote, cliques espaçados por 75 ms, resize e mudança de tema sem estado residual |
| Histórico e conteúdo | Voltar/avançar preservados; conversa demonstrativa mantida e scroll restaurado de 963 px para 963 px, com e sem API nativa |
| Teclado e novas abas | Enter e Ctrl+clique preservam links e URLs reais |
| Movimento reduzido e fallback | Conteúdo acessível sem entrada vertical tardia |
| Next.js DevTools | Sem erros de configuração ou runtime |
| Retomada e preferências ambientais | 19 verificações aprovadas, sem erros JavaScript ou de recursos; pausa acessível fora do rodapé e painel até 320 px |

`validation-results.json` contém verificações e frames; `geometry-results.json` analisa a distância entre as telas, a sincronização, a origem de captura e a estabilidade do header. `edge-case-results.json` registra interrupções reais e restauração do histórico. Screenshots `after-*.png` mostram os estados finais.

Nas amostras finais, a origem vertical e a posição do header variaram zero pixels. A diferença entre a distância dos snapshots e a largura medida ficou em no máximo 0,005 px, dentro do arredondamento dos valores serializados. A diferença normalizada de progresso entre o indicador e as páginas ficou abaixo de 0,001%. Esses números descrevem as amostras coletadas, sem estabelecer garantia de FPS.

[Gravação curta das transições](directional-transitions.webm): navegação natural nos dois sentidos, sem desacelerar ou pausar as animações. `midpoint-right.png` e `midpoint-left.png` são capturas de inspeção com os participantes explicitamente pausados em 300 ms; não são evidência de performance ou de sincronização temporal natural.

Nas rodadas completas houve uma requisição incidental a `/favicon.ico` com 404. Os metadados existentes já declaram um SVG vazio e não foram alterados nesta tarefa. Uma reprodução isolada do histórico e Ctrl+clique, com e sem View Transitions, não repetiu o erro. O runner preserva as ocorrências em `resourceNotes`, separadas de erros JavaScript e das verificações de transição; não bloqueia ou simula a resposta desse recurso. Investigação do favicon permanece fora deste escopo.

Limitações: validação visual e automatizada em Chrome; não foram executados Safari, Firefox, aparelhos físicos ou leitor de tela real. O fallback foi exercitado removendo a API no contexto de teste. Conforme o guia da versão instalada do Next.js, o histórico usa restauração nativa e não dispara a animação de View Transitions; não foi introduzida uma camada para alterar esse comportamento. As gravações em desenvolvimento não comprovam FPS em hardware de produção.

## Arquivos e reprodução

Produção: `src/components/RouteTransition.tsx`, `src/components/HomeEntrance.tsx`, `src/components/DesktopNavigation.tsx`, `src/app/globals.css`, `src/styles/design-tokens.css`, `src/components/Footer.tsx`, `src/components/Sidebar.tsx`, `src/utils/pt-BR.json`. Documentação: `README.md`, índice dos protótipos e este diretório de evidências. Nenhum arquivo removido.

Scripts locais, fora da aplicação: `validate.cjs`, `analyse.cjs`, `edge-cases.cjs`, `record.cjs`, `preferences.cjs` e o diagnóstico histórico `reproduce.cjs`. Com o servidor em `localhost:3000`, configurar `PLAYWRIGHT_PATH` para a instalação disponível da ferramenta e executar com Node, nesta ordem: `validate.cjs`, `analyse.cjs`, `edge-cases.cjs`, `record.cjs`, `preferences.cjs`. `record.cjs` gera a gravação curta e as capturas de inspeção.

Sugestão de commit:

```text
fix(navegacao): sincroniza transições horizontais e corrige salto da Home

Mantém os dois snapshots adjacentes, coordena o indicador e o stagger
e estabiliza a captura sem alterar scroll, histórico ou temas.
Move a pausa ambiental para preferências acessíveis fora do rodapé.
```
