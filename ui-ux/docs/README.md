# UI/UX — Portfolio Platform

Documentação de Ferramentas de IA para UI/UX da pós-graduação em Engenharia de IA. O Módulo 01 — Discovery & Refinement produziu briefings, requisitos, diagramas e catálogos. O Módulo 02 — Design System e Design Tokens está na etapa de propostas textuais de design e preparação do gerador compartilhado; nenhum CSS ou identidade visual foi implementado por esta reorganização.

Este índice cobre `ui-ux/docs/`. Consulte o [índice geral](../README.md) para a separação entre documentação, [protótipos](../prototypes/README.md) e implementação. As descrições de etapa dos artefatos preservam o contexto das aulas; os tokens e componentes já existentes estão documentados no README da aplicação, sem implementação ou refatoração nesta manutenção.

O Portfolio Platform é um monólito modular com três produtos independentes. Sua Home apresenta o ecossistema como Product Hub, sem ser um quarto backend ou módulo funcional. A situação da aplicação e seus comandos permanecem no [README da raiz](../../README.md).

## Organização e fonte única de verdade

| Diretório | Responsabilidade |
|---|---|
| [instructions/](instructions/) | Uma cópia canônica de cada prompt comum: 01, 02, 05, 06 e 07 |
| [design-system/](design-system/README.md) | Fundamentos visuais globais e convenções de temas/tokens |
| [portfolio-platform/](portfolio-platform/README.md) | Proposta de design da Home e do Product Hub |
| [portfolio-ai/](portfolio-ai/README.md) | Produto público para recrutadores e gestores; identidade índigo |
| [mcp-portfolio-server/](mcp-portfolio-server/README.md) | Console técnico de natureza administrativa; identidade ciano |
| [portfolio-knowledge-service/](portfolio-knowledge-service/README.md) | Consulta pública e gestão administrativa autenticada do catálogo; identidade esmeralda |

O [briefing global](design-system/design-briefing-global.md) governa as decisões compartilhadas. Os briefings específicos preservam marca, densidade, UX e rastreabilidade; não recebem cópias da base global. Os catálogos e prompts de UX Writing permanecem separados por domínio. A terminologia da aplicação é consultada em [src/utils/pt-BR.json](../../src/utils/pt-BR.json), sem mesclar ou regenerar esse catálogo.

## Árvore documental

```text
ui-ux/docs/
├── README.md
├── instructions/
│   ├── system/
│   │   ├── 01-system-instructions-refinement.md
│   │   ├── 06-design-tokens-generator.md
│   │   └── 07-a11y-component-generator.md
│   └── user/
│       ├── 02-mermaid-create.md
│       └── 05-readme-generator.md
├── design-system/
│   ├── README.md
│   └── design-briefing-global.md
├── portfolio-platform/
│   ├── README.md
│   └── docs/
│       └── design-briefing-home.md
├── portfolio-ai/
│   ├── README.md
│   ├── docs/
│   │   ├── briefing.md
│   │   ├── requirements_portfolio-ai.md
│   │   └── design-briefing-portfolio-ai.md
│   ├── instructions/
│   │   ├── system/
│   │   │   └── 03-system-instructions-ux-writing-portfolio-ai.md
│   │   └── user/
│   │       └── 04-ux-writer.md
│   └── utils/
│       └── pt-BR.json
├── mcp-portfolio-server/
│   ├── README.md
│   ├── docs/
│   │   ├── briefing.md
│   │   ├── requirements_mcp-portfolio-server.md
│   │   └── design-briefing-mcp-console.md
│   ├── instructions/
│   │   ├── system/
│   │   │   └── 03-system-instructions-ux-writing-mcp-portfolio-server.md
│   │   └── user/
│   │       └── 04-ux-writer.md
│   └── utils/
│       └── pt-BR.json
└── portfolio-knowledge-service/
    ├── README.md
    ├── docs/
    │   ├── briefing.md
    │   ├── requirements_portfolio-knowledge-service.md
    │   └── design-briefing-knowledge-studio.md
    ├── instructions/
    │   ├── system/
    │   │   └── 03-system-instructions-ux-writing-portfolio-knowledge-service.md
    │   └── user/
    │       └── 04-ux-writer.md
    └── utils/
        └── pt-BR.json
```

## Prompts e sequência das atividades

A numeração registra a sequência das aulas, não versões semânticas nem uma execução automática.

| Ordem | Instrução | Escopo e resultado |
|---|---|---|
| 01 | [System Message de refinamento](instructions/system/01-system-instructions-refinement.md) | Comum; analisa o briefing do produto e produz riscos, estados, cenários ocultos e conflitos |
| 02 | [User Message Mermaid](instructions/user/02-mermaid-create.md) | Comum; produz o fluxo do produto a partir dos requisitos, sem substituir sua análise |
| 03 | System Message de UX Writing: [AI](portfolio-ai/instructions/system/03-system-instructions-ux-writing-portfolio-ai.md), [MCP](mcp-portfolio-server/instructions/system/03-system-instructions-ux-writing-mcp-portfolio-server.md), [Knowledge](portfolio-knowledge-service/instructions/system/03-system-instructions-ux-writing-portfolio-knowledge-service.md) | Específico; define voz, vocabulário, segurança e contrato das mensagens |
| 04 | User Message de extração: [AI](portfolio-ai/instructions/user/04-ux-writer.md), [MCP](mcp-portfolio-server/instructions/user/04-ux-writer.md), [Knowledge](portfolio-knowledge-service/instructions/user/04-ux-writer.md) | Específico; produz mensagens coerentes com estados e requisitos de cada domínio |
| 05 | [User Message de README](instructions/user/05-readme-generator.md) | Comum; documenta o destino solicitado com referências globais e específicas |
| 06 | [System Message Design Tokens Generator](instructions/system/06-design-tokens-generator.md) | Comum; contrato de geração futura de uma única folha de estilos a partir das cinco fontes de design |
| 07 | [System Message A11y Component Generator](instructions/system/07-a11y-component-generator.md) | Comum; regras para componentes acessíveis que consomem os tokens existentes, quando uma implementação for solicitada |

Os exemplos financeiros existentes no prompt 02 são material didático histórico, não requisitos do Portfolio Platform. Use o domínio e os requisitos de cada produto como contexto; não acrescente regras de saldo ou pagamento aos produtos. O diagrama de cada produto continua incorporado ao seu arquivo de requisitos.

## Cinco fontes de design do Módulo 02

1. [Briefing global do Design System](design-system/design-briefing-global.md).
2. [Briefing da Home — Portfolio Platform](portfolio-platform/docs/design-briefing-home.md).
3. [Briefing de Portfolio AI](portfolio-ai/docs/design-briefing-portfolio-ai.md).
4. [Briefing de MCP Portfolio Server](mcp-portfolio-server/docs/design-briefing-mcp-console.md).
5. [Briefing de Portfolio Knowledge Service — Knowledge Studio](portfolio-knowledge-service/docs/design-briefing-knowledge-studio.md).

Home e layout compartilhado utilizam os tokens globais neutros. As identidades dos produtos usam os valores locais e os identificadores previstos `portfolio-ai`, `mcp-console` e `knowledge-studio` em `data-module`, com `data-theme` global no `html`. Os atributos permanecem propostas de integração, não recursos implantados por esta tarefa.

## Como reproduzir os prompts

1. Escolha o produto e leia seu README, `docs/briefing.md`, requisitos e limitações de contrato. Use o prompt compartilhado 01 como instrução de trabalho e o briefing específico como entrada. Revise a saída antes de atualizar qualquer requisito.
2. Forneça os requisitos revisados ao prompt compartilhado 02. Confira o caminho feliz, os caminhos infelizes e os estados; preserve o texto dos requisitos e mantenha o diagrama no documento correspondente.
3. Em conversa de UX Writing, forneça o System Message 03 e o User Message 04 do mesmo produto, junto dos requisitos e fluxos. Revise schema, significado, privacidade e textos antes de salvar o catálogo próprio. Não mescle prefixos AI_, MCP_ e KS_.
4. Execute o prompt compartilhado 05 com o destino do README explicitado, a árvore real, os prompts globais/específicos e seus artefatos. Inclua o README anterior e os briefings de design afetados. Atualizar documentação não requer regenerar requisitos, diagramas ou mensagens.
5. Para uma atividade futura de tokens, forneça o prompt 06 e as cinco fontes acima. Reconfirme a versão instalada do Tailwind; revise divergências antes de gerar a folha única prevista. A refatoração documental atual não executa a geração nem integra CSS.
6. Para gerar um componente, consulte o prompt 07, os tokens e componentes atuais, os requisitos e o catálogo aplicáveis. A existência da instrução ou de um protótipo não autoriza implementação fora do escopo solicitado.

No ChatGPT, System Messages são fornecidas como instruções de trabalho na conversa; isso não equivale a controlar o papel nativo de sistema de uma API. Se a ferramenta oferecer campos separados, use os papéis correspondentes. A disciplina foi adaptada do Google AI Studio/Gemini para o ChatGPT com revisão humana, sem pipeline automatizado de chamadas de LLM. Esses são prompts de design-time; não são instruções de runtime dos produtos.

Para tarefas já concluídas, consulte os artefatos existentes antes de solicitar nova geração. Registre modelo, parâmetros disponíveis, entradas e referência de versão quando houver evidência; não invente configurações ou testes executados.

## Adição e manutenção de artefatos

- Use nomes em kebab-case para novos diretórios documentais. Preserve os nomes dos artefatos existentes que mantêm rastreabilidade acadêmica.
- Coloque decisões comuns no briefing global e apenas especializações no produto. Inclua links relativos para as fontes; não replique paletas ou prompts canônicos nos módulos.
- Mantenha os prompts 03/04 e catálogos em cada produto, mesmo quando compartilham partes do texto. Responsabilidade e contexto definem a separação.
- Não renumere as atividades. Inclua novos artefatos na árvore, no README responsável e nas instruções de reprodução quando aplicável.
- Diferencie proposta, condição de backend e implementação comprovada. A natureza administrativa do MCP/Knowledge não comprova autenticação ou autorização existentes.
- Preserve requisitos, diagramas, catálogos e blocos automáticos do Next.js. Mudanças de código, dependências, CSS ou contratos exigem outra tarefa.
- Valide os links locais e compare hashes dos artefatos preservados, incluindo arquivos novos e renomeados ainda não rastreados. Revise `git diff --check`, `git diff --stat` e `git status --short` antes da revisão humana; não faça commit ou push automaticamente.

## Histórico da reorganização

A árvore documental anteriormente em `docs/ui-ux/` passou para `ui-ux/docs/`, sem mudança de sua organização interna. São 31 documentos preservados pela movimentação manual. Os links relativos internos mantêm a mesma profundidade; referências operacionais com o prefixo antigo foram corrigidas nos índices, READMEs e no prompt 07. O índice geral e as orientações de protótipos estão um nível acima, em `ui-ux/`.

O comentário de origem em `src/styles/design-tokens.css` conserva o prefixo `docs/ui-ux/` usado na geração original. Ele é metadado histórico, não um import ou caminho resolvido pelo build; sua correspondência atual é `ui-ux/docs/`. A folha de tokens permanece integralmente preservada nesta manutenção.

Os quatro prompts comuns foram comparados por SHA-256: as três cópias de cada arquivo eram idênticas. Uma cópia canônica foi movida para `instructions/` e oito cópias redundantes foram eliminadas. Os prompts 05 e 06 foram então ampliados para a nova organização; 01 e 02 conservaram seu conteúdo. Os seis prompts específicos 03/04 não foram unificados.

| Diretório documental histórico | Diretório atual |
|---|---|
| `portfolio_ai-assistente_de_carreira_inteligente` | `portfolio-ai/` |
| `mcp_portfolio_server-console_de_ferramentas` | `mcp-portfolio-server/` |
| `portfolio_knowledge_service-gestão_da_base_de_conhecimento` | `portfolio-knowledge-service/` |

Os cabeçalhos “Entrada”/“Instrução comum” e comentários “Fonte” em requisitos e diagramas conservam caminhos históricos usados na aula, como `requirements/01-requirements.md`, `ui-ux/instructions/01-system-instructions-refinement.md` e `01-refinement-*.md`. Não são links operacionais nem arquivos a recriar. Os caminhos atuais para reprodução são os links deste índice e dos READMEs específicos. As contagens e diagramas de discovery permanecem ligados aos catálogos originais.

Os três briefings de design existentes e as cópias do prompt 06 estavam fora do rastreamento Git na inspeção inicial. Foram incluídos na reorganização autorizada; sua ausência no diff de arquivos rastreados não deve excluí-los da revisão.

## Revisões pendentes

A base compartilhada dos três briefings do Módulo 02 era idêntica, sem conflito de valores na extração. A proposta tipográfica do Módulo 02 difere de opções históricas de discovery, especialmente Inter/JetBrains Mono no console; a diferença e os valores ainda não detalhados estão registrados no briefing global para revisão. Não houve escolha silenciosa entre versões divergentes.

O Tailwind instalado é 4.3.3. A estratégia de `@theme inline`, `@custom-variant`, propriedades `--ds-`, tema global e escopos de marca é compatível com os mecanismos inspecionados; nenhum CSS foi gerado ou compilado nesta tarefa. Contraste aplicado, acessibilidade da interface final, carregamento de fontes, temas e integração dos contratos permanecem trabalhos posteriores.
