# Briefing de design — Portfolio Platform — Home

**Módulo 02 — Design System e Design Tokens**
**Status:** proposta de design para revisão; elementos visuais ainda não implementados.

## Objetivo e limites

Apresentar o Portfolio Platform e facilitar o acesso aos três produtos, deixando claras suas responsabilidades e seus públicos. A Home funciona como Product Hub, expressando a identidade global do ecossistema. Não é um quarto backend, um módulo funcional independente ou um dashboard administrativo.

Esta proposta utiliza a estrutura semântica existente como referência. Não modifica componentes, rotas, dados, mensagens ou estilos e não antecipa funcionalidades de negócio.

## Direção de marca

Transmitir modernidade, credibilidade, excelência técnica, inovação e organização. Identidade premium, minimalista, tecnológica e profissional. Evitar excesso de gradientes, efeitos neon, glassmorphism exagerado, elementos decorativos gratuitos e animações que prejudiquem a navegação.

## Base visual e identidade neutra

Herdar os tokens e convenções do [briefing global do Design System](../../design-system/design-briefing-global.md), fonte única das decisões compartilhadas. A identidade principal da Home explicita os seguintes papéis neutros, coerentes com essa fonte:

| Papel | Light Mode | Dark Mode |
|---|---|---|
| Primary | #334155 | #CBD5E1 |
| Primary hover | #1E293B | #E2E8F0 |
| Primary foreground | #FFFFFF | #0F172A |
| Focus ring | #334155 | #CBD5E1 |

As demais cores são herdadas do briefing global, sem duplicação de paleta. Home e layout compartilhado não recebem a identidade de um produto inteiro. Não criar `data-module` específico para a plataforma.

## Representação das identidades dos produtos

Os elementos que representam cada produto utilizam sua marca local. Consultar os valores exatos nas respectivas fontes, sem redefini-los aqui:

| Produto | Identidade | Fonte |
|---|---|---|
| Portfolio AI | Índigo | [Briefing de design](../../portfolio-ai/docs/design-briefing-portfolio-ai.md) |
| MCP Portfolio Server | Ciano | [Briefing de design](../../mcp-portfolio-server/docs/design-briefing-mcp-console.md) |
| Portfolio Knowledge Service | Esmeralda | [Briefing de design](../../portfolio-knowledge-service/docs/design-briefing-knowledge-studio.md) |

Na futura integração, o destaque de cada representação deve permanecer local, respeitando os escopos `data-module` já previstos nesses briefings. Cor não substitui nome, subtítulo, descrição ou indicação da natureza de acesso e não representa severidade.

## Hierarquia e organização visual conceitual

| Região | Diretriz | Referência existente |
|---|---|---|
| Header | Identificar a plataforma e preservar o salto ao conteúdo principal | [Header](../../../../src/components/Header.tsx) |
| Navegação compartilhada | Destinos claros e consistentes; adaptar a apresentação às telas sem duplicar ações desnecessárias | [Navigation](../../../../src/components/Navigation.tsx) e [Sidebar](../../../../src/components/Sidebar.tsx) |
| Hero | Apresentar o nome Portfolio Platform e uma descrição concisa do ecossistema, com hierarquia editorial | [Home](../../../../src/app/page.tsx) |
| Produtos | Agrupar os três produtos, explicar responsabilidades e públicos e permitir comparação direta | Seção semântica da Home e [dados dos módulos](../../../../src/data/modules.ts) |
| Cards de navegação | Nome oficial, subtítulo, descrição e ação principal com link descritivo | [ModuleCard](../../../../src/components/ModuleCard.tsx) |
| Footer | Identificação consistente do ecossistema, sem conteúdo administrativo privado | [Footer](../../../../src/components/Footer.tsx) |

O [Root Layout](../../../../src/app/layout.tsx) já compartilha as regiões e um único conteúdo principal. “Hero” é uma diretriz de apresentação para o título e a descrição existentes, não a afirmação de que um novo componente foi criado. A proposta não exige alterar a estrutura atual nesta tarefa.

Prever desktop, tablet e dispositivos móveis: cards e navegação devem se reorganizar para leitura e acesso às ações, mantendo a ordem lógica e o foco. Não definir breakpoints próprios em conflito com a base global nem escolher posicionamento visual por meio desta refatoração documental.

## Responsabilidades, públicos e natureza de acesso

Portfolio AI apresenta a trajetória profissional, acadêmica e técnica de Pedro Santos a recrutadores e gestores de tecnologia, com base em informações documentadas. Sua experiência prevista é pública.

MCP Portfolio Server é um console destinado à exploração, inspeção e execução controlada de ferramentas MCP por desenvolvedores, engenheiros de IA e operadores técnicos. Sua natureza prevista é administrativa.

Portfolio Knowledge Service é um ambiente administrativo para consulta e gestão do catálogo profissional, acadêmico e técnico consumido pelo MCP Portfolio Server e pelo Portfolio AI. Destina-se a gestores do catálogo, engenheiros de IA e desenvolvedores, com foco em integridade e rastreabilidade.

Projetar uma indicação textual clara da natureza pública ou administrativa de cada produto, sem ícones ou cor como único sinal. Isso é uma proposta de design: a estrutura atual ainda não contém um mecanismo de controle de acesso. Autenticação e autorização dependem de etapas posteriores e da validação dos contratos; não apresentar badges como prova de proteção.

## Tipografia e espaçamento

Herdar Geist e Geist Mono, escala tipográfica, pesos, alturas de linha, espaçamento em múltiplos de 4px e demais definições globais. Priorizar títulos claros, textos concisos e leitura confortável, com hierarquia editorial. Geist Mono fica reservado a conteúdo técnico pertinente, sem introduzir código decorativo no hub. O uso das fontes é proposto, sem afirmar carregamento atual.

## Rotas existentes

| Destino | Página |
|---|---|
| `/` | Portfolio Platform |
| `/portfolio-ai` | Intelligent Career Assistant |
| `/mcp-portfolio-server` | Developer Console |
| `/portfolio-knowledge-service` | Knowledge Studio |

Preservar os destinos definidos nos dados e páginas atuais. Não criar novas rotas, redirecionamentos de acesso ou ações de negócio.

## Acessibilidade e segurança

WCAG 2.2 AA é o objetivo de design, não uma certificação já obtida. Prever navegação por teclado, foco visível, hierarquia semântica, contraste adequado nos dois temas, áreas interativas acessíveis, movimento reduzido e links/ações claramente identificados. Preservar a navegação por links, o salto ao conteúdo e a identificação das regiões existentes; não propor interativos aninhados.

Não exibir métricas privadas, documentos, credenciais, resultados de ferramentas ou informações administrativas na Home. O hub não estabelece conexão com backends nem demonstra que permissões estão ativas.

## Internacionalização e rastreabilidade

Consultar [src/utils/pt-BR.json](../../../../src/utils/pt-BR.json). Preservar Portfolio Platform, Portfolio AI, MCP Portfolio Server, Portfolio Knowledge Service e os subtítulos oficiais. Usar como referência os textos atuais `PLATFORM_DESCRIPTION`, `PLATFORM_MODULES_TITLE` e as chaves de nome, subtítulo, descrição e acesso de cada produto. Nenhum catálogo ou nova chave é gerado, modificado ou mesclado nesta tarefa.

Os papéis e públicos derivam também dos [briefings de Portfolio AI](../../portfolio-ai/docs/briefing.md), [MCP Portfolio Server](../../mcp-portfolio-server/docs/briefing.md) e [Portfolio Knowledge Service](../../portfolio-knowledge-service/docs/briefing.md), com suas restrições de acesso e funcionalidades condicionais preservadas.

## Entregável e próximos passos

Briefing textual do Módulo 02 para compor, com a base global e os três produtos, as cinco fontes do [Design Tokens Generator](../../instructions/system/06-design-tokens-generator.md). Nenhuma folha CSS, tema, wireframe, identidade visual aplicada, integração ou componente novo é entregue nesta atividade. Validação visual, contraste aplicado e aprovação da proposta pertencem às etapas posteriores.
