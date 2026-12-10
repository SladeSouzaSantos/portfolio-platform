# UI/UX — índice geral

Este diretório reúne os artefatos da disciplina de Ferramentas de IA para UI/UX do Portfolio Platform. A organização separa documentação, exploração visual e implementação definitiva, preservando a rastreabilidade das aulas e das decisões de cada produto.

| Local | Responsabilidade |
|---|---|
| [docs/](docs/README.md) | Discovery, requisitos, briefings, Design System, prompts e catálogos de UX Writing |
| [prototypes/](prototypes/README.md) | Exportações originais, propostas visuais, screenshots e referências organizadas por produto e ferramenta |
| [src/](../src/) | Implementação definitiva em React, Next.js, TypeScript e Tailwind CSS |
| `public/` | Recursos estáticos efetivamente utilizados pela aplicação |

```text
ui-ux/
├── README.md
├── docs/
│   ├── README.md
│   ├── design-system/
│   ├── instructions/
│   ├── portfolio-platform/
│   ├── portfolio-ai/
│   ├── mcp-portfolio-server/
│   └── portfolio-knowledge-service/
└── prototypes/
    ├── README.md
    └── portfolio-ai/
        └── stitch/
            └── career_assistant.html
```

## Etapas e fontes de verdade

| Etapa | Referência e responsabilidade |
|---|---|
| Discovery e refinamento | Briefings e requisitos de [Portfolio AI](docs/portfolio-ai/README.md), [MCP Portfolio Server](docs/mcp-portfolio-server/README.md) e [Knowledge Studio](docs/portfolio-knowledge-service/README.md); preservar regras, riscos e diagramas |
| Engenharia de prompts | [Instruções compartilhadas](docs/instructions/) e instruções específicas por produto; registrar entradas e resultados sem confundir prompts de aula com instruções de runtime |
| UX Writing | Catálogos locais de cada produto em `docs/<produto>/utils/`; textos efetivamente consumidos pela aplicação em [src/utils/pt-BR.json](../src/utils/pt-BR.json) |
| Design System | [Briefing global](docs/design-system/design-briefing-global.md), [Home](docs/portfolio-platform/README.md) e briefings específicos; propostas visuais não alteram essas fontes automaticamente |
| Design Tokens | [Folha centralizada](../src/styles/design-tokens.css), consumida por [globals.css](../src/app/globals.css); manter semântica, temas e escopos de marca |
| Acessibilidade | [Gerador 07](docs/instructions/system/07-a11y-component-generator.md), requisitos dos produtos e validação dos componentes; o [ErrorModal](../src/components/ErrorModal.tsx) já integra os componentes compartilhados |
| Prototipação visual | [Referências originais](prototypes/README.md); Google Stitch e Figma são alternativas em avaliação, sem escolha definitiva de ferramenta |
| Implementação definitiva | [Aplicação em src/](../src/) e [README principal](../README.md); implementar somente o escopo autorizado após revisar requisitos, tokens e acessibilidade |
| Validação | Tipagem, lint, build, rotas e navegação; links documentais, integridade dos artefatos e isolamento dos protótipos |

Os status registrados nos briefings e documentos de aulas anteriores descrevem aquela etapa. Consulte o README principal e o código existente para o estado atual da aplicação. Uma exportação visual não comprova aprovação, acessibilidade, autenticação ou integração com backends.

## Manutenção e integridade

- A documentação anteriormente localizada em `docs/ui-ux/` foi movida para `ui-ux/docs/`, preservando sua organização interna. Os links operacionais devem usar os caminhos atuais.
- Referências históricas de entradas, instruções e fontes de aulas permanecem documentadas no [índice documental](docs/README.md). Não recrie diretórios antigos para satisfazê-las.
- Adicione protótipos conforme as [orientações de organização e revisão](prototypes/README.md). Não crie diretórios vazios para ferramentas ou produtos ainda sem artefatos.
- Preserve o código exportado e os recursos associados. Implementações futuras devem ser feitas em `src/`, consumindo os tokens e textos do projeto, com recursos de produção selecionados para `public/` quando necessários.
- O TypeScript e o ESLint excluem `ui-ux/prototypes/`; o Tailwind aplica uma exclusão de descoberta no CSS global. Não importe esses arquivos no código de produção nem os acrescente como entrypoints, fontes de classes ou recursos públicos.
- O projeto não possui configuração dedicada de testes automatizados nem pipeline de CI/CD versionado. Se forem adicionados, mantenha a descoberta de código e os artefatos de distribuição restritos à aplicação; preserve os protótipos no Git.

Os comandos de validação e as quatro rotas existentes estão no [README da aplicação](../README.md). Esta reorganização não implementa os protótipos, não altera requisitos nem aprova propostas visuais.
