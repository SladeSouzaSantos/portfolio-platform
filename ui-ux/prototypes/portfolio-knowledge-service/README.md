# Knowledge Studio — demonstração de consulta

Experiência atual: [consulta pública e administração demonstrativa](public-admin/README.md), com Login, sessão, Logout, estados de acesso e prévias de gerenciamento. As evidências históricas desta página permanecem preservadas.

Acabamento atual dos controles: [Login e sidebar](login-sidebar/README.md), com campos integrados, ação pill, dispensa animada e largura/labels coordenados da navegação.

Refinamento complementar: [tooltip do toggle e botão de Login](tooltip-login/README.md), com dica neutra configurável e ícone de entrada coordenado com o modal.

Refinamento atual de navegação interna: [Modular Assembly Transition](modular-assembly/README.md), com desmontagem por blocos, commit oculto e montagem progressiva. A [Vortex Transition](vortex-transition/README.md) e as evidências abaixo são históricas, preservadas para rastreabilidade.

Implementação inicial da rota `/portfolio-knowledge-service`, em 12/12/2026. Os dados são inteiramente fictícios e ficam em memória. A demonstração não confirma contratos, permissões, integridade documental ou atualização dos consumidores. Não houve instalação de dependências nem alterações nas interfaces da Home, Portfolio AI ou MCP Console.

## Fontes e direção

Foram consultados `AGENTS.md`, os índices de UI/UX, [briefing](../../docs/portfolio-knowledge-service/docs/briefing.md), [briefing visual](../../docs/portfolio-knowledge-service/docs/design-briefing-knowledge-studio.md), [requisitos](../../docs/portfolio-knowledge-service/docs/requirements_portfolio-knowledge-service.md), catálogo KS_ e os prompts 07/10. O briefing global, os Design Tokens e os componentes existentes governam os elementos compartilhados.

A organização do workspace e a consulta contextual seguem a direção de Linear, Notion e Directus solicitada no briefing. As páginas públicas de [Linear](https://linear.app/) e [Notion](https://www.notion.com/product) foram consultadas como referências de hierarquia e organização. A página `/studio` do Directus não ficou acessível à ferramenta de pesquisa; não houve extração de interface ou assets. Nenhum recurso externo foi incorporado.

Aplicação das skills instaladas Emil Design Engineering, Transitions.dev e Transitions Polish: resposta imediata, foco previsível, animação curta e interrompível, superfícies administrativas sem efeitos decorativos recorrentes. Não foi copiada uma escala de tokens externa.

## Decisões de implementação

- Uma rota App Router, com componente interativo local e oito áreas internas. Header, Footer, navegação da plataforma, tema, preferências, AmbientBackground e transições globais continuam sendo os existentes.
- Sidebar recolhível em desktop; disclosure com botão nativo em telas menores. Busca, filtros, ordenação, página, seleção e prévia de estado são preservados por domínio durante a navegação interna. Não são persistidos após recarregar a página.
- Tabelas HTML com `caption`, cabeçalhos e `aria-sort`. Em telas pequenas, informações secundárias passam para o título ou para a inspeção, mantendo consulta, seleção, visibilidade, filtros e paginação disponíveis. A rolagem da tabela, se necessária com zoom/textos extensos, é local.
- Inspeção em `dialog.showModal()`, seguindo o padrão nativo já adotado pelo `ErrorModal`; não se reutilizou um modal de erro para detalhes de catálogo. O navegador fornece top layer e inércia externa. Título recebe foco; Escape fecha; origem é restaurada. Abas implementam roving tabindex, setas, Home e End. Registros relacionados têm navegação de ida e volta sem trocar a área de origem.
- `Tooltip` compartilhado mantém nomes visíveis/acessíveis na navegação recolhida. Geist e Geist Mono usam os arquivos locais existentes. CSS é restrito ao escopo `knowledge-studio`; não foram alterados tokens ou estilos globais.
- Tabela nativa e pequenas funções de consulta são suficientes para 32 fixtures. Não há necessidade de TanStack Table nesta etapa.
- Entrada discreta de conteúdo com GSAP: opacidade, 160ms pelo token `--ds-duration-normal`, curva `--ds-motion-enter-ease`, sem tradução ou malha pixelizada. Mudanças por teclado dispensam o tween; foco, nova interação, redimensionamento ou redução de movimento finalizam uma entrada em andamento. `useGSAP` reverte o contexto e remove listeners/subscrição na atualização ou desmontagem. Filtros não têm atraso ou debounce artificial.

## Fixtures e semântica

| Domínio | IDs únicos |
|---|---:|
| Projetos | 8 |
| Experiências profissionais | 3 |
| Formação acadêmica | 3 |
| Cursos e certificações | 5 |
| Competências e tecnologias | 6 |
| Fontes e evidências | 5 |
| Documentos e snapshots | 2 |
| Total | 32 |

Os indicadores derivam dos próprios registros. Há **3 cursos concluídos**, **7 associações com trilhas**, **0 arquivos anexados** e **1 referência intencionalmente ausente**. O total de cursos usa IDs únicos; o atalho de conclusões aplica filtro estruturado de situação. Uma busca textual por “concluído” não é usada como regra de agregação.

O tipo `Datum` separa `known`, `missing`, `unknown` e `not-applicable`. A fixture PRJ-003 mantém zero conhecido de entregas e arquitetura não informada. Períodos profissionais sobrepostos ou parciais não geram cálculos de senioridade, dedicação exclusiva ou vínculo atual. Componentes aprovados, pendentes e tópicos curriculares têm rótulos próprios.

Visibilidade privada é apenas classificação de fixture; não protege conteúdo nem representa uma sessão autorizada. Não há informações privadas reais. “Verificação ilustrativa” descreve um exemplo, sem alegar conferência externa. Associação tecnológica e evidência documental não viram avaliação de competência.

Snapshots usam revisões explicitamente ilustrativas (`demo-v1` e `demo-v2`), sem arquivos ou hashes fabricados. A comparação de versões não confirma integridade, publicação ou ingestão. Atualidade de servidor, hash e ingestão permanecem não confirmados. Não existem eventos de auditoria inventados.

## Estados e rastreabilidade

“Prévia de estados” é um laboratório de apresentação, identificado como local, por área. Não há requisição de servidor em andamento. Loading usa skeleton estático; empty oculta linhas; error preserva filtros/seleção e oferece restauração local; partial mantém os registros e identifica a seção de fontes indisponível; stale identifica a desatualização como prévia, sem inventar data de consulta. Campos incompletos aparecem nas próprias fixtures.

| Requisitos / cenários | Cobertura demonstrativa |
|---|---|
| KS-R08/R09/R16, KS-S04–S14, KS-C10/C11/C15–C19/C32 | Indicadores calculados, escopos, deduplicação, consulta síncrona, filtros, paginação limitada ao recorte completo local, estados de apresentação |
| KS-R05/R10, KS-S16/S17/S19/S20, KS-C06/C07/C12–C16/C20/C21 | Inspeção, relacionamentos, fontes, períodos parciais, situação acadêmica, dados ausentes e evidências distintas |
| KS-R13/R14, KS-S32/S33/S35, KS-C26–C28 | Metadados ilustrativos, comparação de revisões, integridade/ingestão desconhecidas e auditoria indisponível |
| KS-R17/R18, KS-S36, KS-C30/C31 | Sidebar adaptável, teclado, foco nativo, tabelas responsivas, reset de filtros, tema e movimento compartilhados |
| KS-R01–R04/R06/R07/R11/R12/R15, KS-S01–S03/S18/S21–S31/S34 | Dependem dos contratos de backend e políticas de acesso; não implementados como proteção ou escrita fictícia |

O recorte de consulta não representa cumprimento dos requisitos de segurança, mutação ou integração. Cadastro permanece desabilitado e explicado; edição, exclusão, mudança de visibilidade, publicação e sincronização não possuem ações enganosas.

## Arquivos

```text
src/
├── app/portfolio-knowledge-service/
│   ├── page.tsx
│   ├── fonts.ts
│   └── studio.css
├── components/knowledge-studio/
│   ├── KnowledgeStudio.tsx
│   ├── StudioSidebar.tsx
│   ├── StudioDashboard.tsx
│   ├── CatalogTable.tsx
│   ├── RecordInspector.tsx
│   ├── StudioParts.tsx
│   ├── StudioMotion.tsx
│   └── StudioIcon.tsx
├── data/knowledge-studio-demo.ts
├── lib/knowledge-studio-demo.ts
└── utils/knowledge-studio.pt-BR.json
```

O catálogo de runtime reutiliza mensagens canônicas aplicáveis e acrescenta rótulos de consulta demonstrativa; o catálogo documental não foi reescrito. Dados, consultas e componentes ficam separados.

## Validação e evidências

O roteiro [validate.cjs](validate.cjs) usa o Playwright disponível no ambiente, sem adicioná-lo ao projeto. O caminho do módulo é informado por `PLAYWRIGHT_PATH` e a URL por `STUDIO_URL` (padrão: `http://localhost:3000`). As [evidências](evidence/) são recursos de documentação, excluídos da aplicação, TypeScript, ESLint e descoberta de classes do Tailwind.

Resultados finais são registrados em [validation.json](evidence/validation.json). Capturas incluem Dashboard e Projetos nos dois temas, tablet e mobile, além da inspeção modal. Chrome DevTools também foi utilizado para inspecionar DOM, árvore de acessibilidade, layout responsivo e console. Next.js DevTools consultou os erros de runtime.

| Verificação final | Resultado |
|---|---|
| Playwright / Chrome | **145 verificações aprovadas**, sem erros JavaScript ou requisições de negócio/serviços externos |
| Responsividade | Oito áreas nos dois temas, em 1024, 768, 390 e 320px; inspeção adicional em 1440px. Sem rolagem horizontal do documento |
| Interações | Busca sem acento, filtros, ordenação, paginação, seleção em lote e entre filtros/domínios, inspeção, relações, volta, prévias e recuperação local |
| Teclado / foco | Tab e Shift+Tab, 20 passos em cada direção no modal, inércia do conteúdo externo, Escape, restauração, seta direita/End nas abas, IDs ARIA válidos e título visível após navegação de área longa |
| Movimento | Entrada GSAP concluída com limpeza de opacidade, navegação por teclado imediata, redução manual e do sistema sem tween decorativo |
| Temas / rotas | Controle compartilhado aplicado sem perda de seleção; Home, Portfolio AI e MCP Console acessíveis, sem modificações em seus arquivos |
| `yarn tsc --noEmit` | Aprovado |
| `yarn eslint .` | Zero erros; quatro avisos preexistentes de variáveis não usadas em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` |
| `yarn build` | Aprovado; as quatro rotas permanecem pré-renderizadas estaticamente |
| Next.js DevTools / Chrome console | Sem erros de configuração/runtime ou avisos no console da sessão inspecionada |
| `git diff --check` | Aprovado; branch `dev`, alterações não commitadas |

O teste de foco distingue a interface da página dos controles do próprio navegador: o `dialog` torna o conteúdo externo inerte, mas não bloqueia a barra do Chrome. Nenhuma contenção manual de teclado foi adicionada. Uma execução intermediária sinalizou erro JavaScript sem stack registrada; a instrumentação passou a registrar stacks e as duas execuções seguintes concluíram sem reproduzi-lo (144 e 145 verificações). A evidência final corresponde à execução de 145 verificações.

Os arquivos novos ainda estão não rastreados; por isso `git diff --stat` contabiliza somente os três arquivos previamente versionados modificados. A árvore acima e `git status --short` incluem a implementação nova.

Contrastes medidos no Chrome DevTools, sobre a superfície do workspace: texto principal **17,85:1 / 13,98:1**, texto secundário **7,58:1 / 9,85:1** e marca **5,48:1 / 9,60:1**, respectivamente em light/dark. Esses pares atendem ao mínimo de 4,5:1 para texto normal; não representam uma certificação automática da interface inteira.

## Pendências de integração

Contratos REST, cardinalidades/enums definitivos, autorização, políticas de visibilidade/revogação, arquivos, hashes verificáveis, auditoria, concorrência, mutação, publicação e confirmação da ingestão RAG permanecem pendentes. O modelo local não é um DTO de API. A verificação automatizada e a inspeção do navegador não substituem homologação com leitores de tela e testes nos navegadores/dispositivos de destino.

Sugestão de commit: `feat(knowledge-studio): implementa catálogo demonstrativo de conhecimento`.
