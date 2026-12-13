# Knowledge Studio — Modular Assembly Transition

Retomada e refinamento de **13/12/2026**. Esta é a transição atual entre áreas internas. A [Vortex Transition](../vortex-transition/README.md) foi substituída por decisão de produto; suas gravações e resultados permanecem como histórico.

## Recuperação do workspace

| Estado encontrado | Encaminhamento |
|---|---|
| Branch `dev`, alterações locais de consulta pública, Login, sessão e operações de prévia | Preservadas; nenhuma restauração, limpeza, reinstalação ou descarte |
| Componentes de acesso, projeção de fixtures, documentação e fluxos já implementados | Reinspecionados e validados novamente contra a aplicação renderizada |
| Evidências anteriores de acesso: 203 verificações; regressão: 145 | Preservadas em `public-admin/evidence/`; novas execuções isoladas abaixo |
| Build anterior interrompido, sem resultado conclusivo após reinicialização | Não considerado aprovado; executado novamente nesta retomada |
| Vórtice ainda presente em produção | Substituído pela montagem modular; arquivos geométricos específicos removidos |

A experiência de acesso está detalhada em [consulta pública e administração demonstrativa](../public-admin/README.md). Login, senha visível/oculta, validação, loading explícito, erros, acesso negado, expiração, Logout e formulários de prévia continuam disponíveis. Nenhuma senha é persistida ou enviada. Não há autenticação ou autorização real.

## Coreografia e implementação

`ModularAssemblyTransition.tsx` mantém destinos solicitado e renderizado separados. O indicador recebe o destino imediatamente. A timeline desmonta os blocos antigos, oculta o corpo e solicita a troca somente ao concluir. Um layout effect confirma a renderização do último destino antes de configurar e revelar os novos alvos. Não há timeout para adivinhar o commit.

- **Desmontagem:** opacidade, escala e pequenos deslocamentos aleatórios por unidade; duração individual de 179,2ms e stagger aleatório total de 100,8ms, totalizando **280ms**.
- **Montagem:** estruturas/títulos primeiro; indicadores em ordem aleatória; tabelas e painéis depois. Os grupos se sobrepõem suavemente e terminam em até **520ms**. Não são etapas com esperas artificiais.
- Posições iniciais/finais são sorteadas uma vez por unidade/fase. Distância máxima lê `--ds-space-sm`; escala mínima é 0,98. A curva usa `--ds-motion-enter-ease` do sistema compartilhado.
- Alvos reais recebem `data-assembly-unit="structure|item|panel"`. Tabelas são unidades inteiras; células não recebem tween. Dashboard tem 17 unidades no recorte público, e listagens aproximadamente sete, conforme os estados visíveis.
- A altura da região fica retida na saída e converge uma vez durante a montagem; não há escala vertical de tabelas, clones, SVG, máscara, Canvas, filtro ou atualização de estado React por frame.
- Header, sidebar, Footer e AmbientBackground não recebem transforms desta transição. O indicador mantém sua própria timeline curta sincronizada com o início da desmontagem. A altura legítima do documento acompanha o conteúdo; não se fixa a altura da maior área.

Parâmetros locais de `studio.css`, restritos ao Knowledge Studio:

| Token | Valor | Responsabilidade |
|---|---|---|
| `--ds-studio-assembly-exit-duration` | 280ms | Desmontagem e movimento do indicador |
| `--ds-studio-assembly-enter-duration` | 520ms | Orçamento da montagem |
| `--ds-studio-assembly-distance` | `var(--ds-space-sm)` | Limite das pequenas variações de posição |
| `--ds-studio-assembly-scale` | 0.98 | Limite inferior da escala por unidade |

Não houve alteração dos Design Tokens globais, tempos das outras interfaces, dependências ou lockfile. Emil Design Engineering, Transitions.dev e Transitions Polish orientaram intensidade discreta, continuidade, interrupção e resposta imediata; nenhuma escala externa foi aplicada ao sistema.

## Estado, interrupções e acessibilidade

Filtros, ordenação, paginação, seleção e prévias permanecem em React por domínio. A saída administrativa limpa o contexto restrito conforme a política de acesso. Durante a animação, o conteúdo fica `inert` e a região informa `aria-busy`; o indicador e os demais controles continuam disponíveis.

Cliques consecutivos na saída atualizam o destino sem reiniciar a desmontagem. Durante a entrada, uma nova solicitação absorve os blocos a partir do progresso atual. Reversão para a área corrente também é tratada. Os estilos do ciclo antigo são revertidos com o corpo oculto antes de animar nós reutilizados pelo React.

Teclado, movimento reduzido, preferência compartilhada, mudança de visibilidade, scroll e resize concluem com segurança. Login/Logout/expiração interrompem imediatamente a transição para aplicar o recorte correto. O foco vai ao título da nova área ou ao controle da nova sessão, sem movimentar o documento quando já visível. Contextos GSAP, timelines, listeners, observer e subscrição são limpos ao terminar ou desmontar.

A regressão identificou uma dica redundante na sidebar expandida que interceptava o próximo botão. O CSS local agora a oculta quando o rótulo está visível; o componente compartilhado não foi alterado.

## Validação e evidências

Roteiros usam o Playwright já disponível no ambiente via `PLAYWRIGHT_PATH`, sem instalação. Os testes existentes foram adaptados aos novos seletores e mantiveram as outras verificações. A saída pode ser isolada por `STUDIO_EVIDENCE` e `STUDIO_ACCESS_EVIDENCE`, preservando evidências históricas.

| Execução atual | Resultado |
|---|---|
| [Acesso público/administrativo](evidence/access/validation.json) | **203 verificações aprovadas**, zero erros JavaScript ou requisições de autenticação/mutação |
| [Regressão do Studio e rotas compartilhadas](evidence/regression/validation.json) | **145 verificações aprovadas**, zero erros JavaScript |
| [Montagem modular](evidence/validation.json) | **46 verificações aprovadas**, zero erros JavaScript; duração observada de aproximadamente **806ms** |
| Matriz visual | Light/dark, desktop 1440px, tablet 768px, mobile 390/320px; regressão adicional em 1024px |
| Interações | Busca/seleção mantidas, cliques rápidos nas duas fases, Tab/Escape, resize, scroll, Logout durante movimento, saída/retorno da rota, redução manual e do sistema |
| Instrumentação | Ordem dos grupos, opacidades distintas, troca após desmontagem, altura retida, inércia, topo estável, ausência de overflow e limpeza dos estilos |
| Chrome DevTools / Next.js DevTools | Diálogo e descrição acessíveis inspecionados; sem erros de console, configuração ou runtime na sessão |

Gravações para homologação: [desktop light/dark](evidence/desktop-light-dark.webm) e [mobile light/dark](evidence/mobile-light-dark.webm). A gravação desktop termina com duas transições em **3× mais lentas**, ajustando somente tokens no contexto de teste. Capturas e [amostras por frame](evidence/slow-motion-samples.json) permitem conferir estruturas primeiro, indicadores escalonados e painéis depois. A medição nominal usa o clique e a mudança efetiva para `idle`, evitando confundir o intervalo parcial de frames capturados com a duração total.

Checks finais: `yarn tsc --noEmit`, `yarn build` e `git diff --check` aprovados. `yarn eslint .` terminou com zero erros e quatro avisos preexistentes no hook de Modernize, sem alterações nesse arquivo. As quatro rotas continuam estáticas; `package.json`, `yarn.lock` e as outras interfaces não tiveram diff. O resultado foi registrado também na documentação de acesso. Evidências foram produzidas com o servidor de desenvolvimento; o badge nativo de compilação pode aparecer nas gravações. Isso não faz parte da interface do produto.

## Arquivos da implementação

Criados: `components/access/{AccessDialog,AuthenticationPreview,SessionControls}.tsx`, `components/access/access.css`, `components/knowledge-studio/{AdministrativePreview,ModularAssemblyTransition}.tsx`, `lib/access-presentation.ts` e `utils/access.pt-BR.json`, todos em `src/`.

Adaptados: `KnowledgeStudio`, `StudioDashboard`, `CatalogTable`, `RecordInspector`, `StudioParts`, `StudioMotion`, `StudioSidebar`, consultas do catálogo, mensagens pt-BR e `studio.css`. Removidos de produção: `VortexTransition.tsx` e `vortex-field.ts`. Briefings, requisitos, catálogos documentais, fluxos, índices e roteiros de validação foram conciliados; a política detalhada está em [access-policy.md](../../../docs/portfolio-knowledge-service/docs/access-policy.md).

## Limites

Prévia de administração não protege dados: fixtures privadas são fictícias e permanecem no bundle. Autenticação compartilhada, autorização no servidor e mutações dependem de contratos futuros. As validações em Chrome não substituem homologação em dispositivos físicos e leitores de tela. Não se afirma uma medição certificada de FPS nem compatibilidade visual homologada em todos os navegadores.

Sugestões de commits, sem execução automática:

- `feat(knowledge-studio): adiciona consulta pública e prévia administrativa`
- `feat(knowledge-studio): substitui vórtice por montagem modular`
