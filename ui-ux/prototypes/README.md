# Protótipos e referências visuais

Este diretório preserva propostas visuais, exportações de ferramentas, screenshots e seus recursos associados. Os artefatos apoiam comparação e revisão durante a disciplina; a implementação definitiva permanece em [src/](../../src/).

Google Stitch e Figma são ferramentas de exploração e prototipação em avaliação. A presença de uma exportação não estabelece uma ferramenta definitiva nem aprova sua interface para produção.

## Organização atual

```text
prototypes/
├── README.md
├── portfolio-platform/
│   └── responsive-menu-refinement/
└── portfolio-ai/
    ├── stitch/
    │   └── career_assistant.html
    └── figma/
        ├── README.md
        ├── references.md
        ├── design-decisions.md
        ├── motion-specifications.md
        ├── figma-specs.md
        ├── figma-manifest.json
        ├── review.html
        ├── preview-server.cjs
        ├── baseline/
        └── premium-concept/
```

| Artefato | Origem e situação |
|---|---|
| [MCP Portfolio Server — Developer Console](mcp-portfolio-server/developer-console/README.md) | Interface demonstrativa implementada, catálogo tipado, Playground, estados independentes, histórico em memória, capturas e validações |
| [Preferências de aparência e acessibilidade](portfolio-platform/appearance-preferences/README.md) | Painel compartilhado após o ThemeToggle, switches de fundo e movimento reduzido, expansão GSAP reutilizada e validações de persistência e acessibilidade |
| [Transições horizontais direcionais](portfolio-platform/directional-page-transitions/README.md) | Diagnóstico do salto vertical da Home, snapshots adjacentes, indicador sincronizado e evidências de navegação, scroll e acessibilidade |
| [Consolidação visual e de movimento](portfolio-platform/final-experience-refinement/README.md) | Switch sol/lua, navegação desktop e transições nativas, cards translúcidos, entrada da Home e superfície externa do chat; preservação do menu responsivo e AmbientBackground |
| [Atmosfera compartilhada e transição de tema](portfolio-platform/ambient-theme-refinement/README.md) | Shader local, intensidades modulares, pausa, fallback e revelação de tema; implementação compartilhada, sem redesign dos módulos |
| [Portfolio AI — acessibilidade e processamento](portfolio-ai/conversation-a11y-refinement/README.md) | Auditoria dos controles, cópia por ícone, revelação textual e demonstração isolada de loading/resposta; sem nova rota pública ou integração de backend |
| [Menu responsivo compartilhado](portfolio-platform/responsive-menu-refinement/README.md) | Refinamento implementado com referência Filter do Transitions.dev; capturas, gravação e validações, com homologação visual pendente |
| [career_assistant.html](portfolio-ai/stitch/career_assistant.html) | Primeiro protótipo de Portfolio AI exportado pelo Google Stitch; original preservado como referência, sem implementação ou aprovação registrada nesta manutenção |
| [Portfolio AI — Figma](portfolio-ai/figma/README.md) | Baseline capturada e proposta editorial nativa em quatro frames; proposta pendente de aprovação, sem redesign em produção. Inclui referências, renders, especificações e limitação tipográfica da importação |

MCP Portfolio Server possui evidências da implementação demonstrativa em `mcp-portfolio-server/developer-console/`. O [Knowledge Studio](portfolio-knowledge-service/README.md) reúne decisões, rastreabilidade, roteiro de validação e capturas da primeira demonstração administrativa. Crie `<produto>/<ferramenta>/` somente ao adicionar um artefato real. Use os nomes de produto `portfolio-platform`, `portfolio-ai`, `mcp-portfolio-server` e `portfolio-knowledge-service`; para ferramentas, por exemplo, `stitch` e `figma`. Evidências de refinamentos implementados podem usar um diretório descritivo dentro do produto correspondente.

## Adição de propostas

1. Preserve a exportação original, incluindo imagens, estilos, scripts e demais recursos fornecidos. Não refatore o código gerado para fazê-lo parecer código de produção.
2. Coloque os arquivos no produto e ferramenta correspondentes. Para propostas adicionais, use um subdiretório identificável sem sobrescrever o original anterior.
3. Registre origem, ferramenta, contexto, prompt ou link disponível e situação da revisão. Não invente versão, data, autoria ou aprovação que não tenham sido fornecidas.
4. Adicione screenshots e recursos associados junto da proposta. Não copie recursos para `public/` enquanto forem apenas referências.
5. Confira credenciais, tokens e dados pessoais antes de versionar; relate achados sem expor seus valores. Confira também dependências externas e condições de uso dos recursos antes de eventual reaproveitamento.
6. Atualize este índice com um link relativo para o artefato e sua situação.

O HTML atual referencia Google Fonts e o CDN do Tailwind. Sua visualização pode executar scripts e depender da rede; o arquivo não é uma exportação autossuficiente para uso offline. Essas referências foram preservadas, sem instalação de dependências no projeto. Não execute exportações desconhecidas sem revisar seu conteúdo.

A exportação também contém `tailwind.config`, `darkMode: "class"`, paleta e escalas próprias. A aplicação usa tokens CSS com prefixo `--ds-`, Tailwind v4 e `data-theme`. Essas diferenças devem ser conciliadas em uma futura implementação revisada; o tema exportado não substitui o Design System do projeto.

## Revisão e implementação futura

Revise cada proposta com os briefings e requisitos do produto, o [Design System global](../docs/design-system/README.md), os [tokens existentes](../../src/styles/design-tokens.css) e as [diretrizes de acessibilidade](../docs/instructions/system/07-a11y-component-generator.md). Identifique divergências de navegação, UX Writing, temas, marca, estados e funcionalidades antes de implementar.

A revisão humana deve registrar o escopo aceito, os ajustes necessários e a decisão no contexto da proposta. O resultado de uma ferramenta não substitui essa decisão. A tarefa de implementação posterior deve traduzir a proposta revisada em componentes React/Next.js acessíveis e classes semânticas do Tailwind, respeitando os contratos e tokens existentes. Não incorporar automaticamente configurações de tema, fontes, bibliotecas, dados ou integrações do HTML exportado.

## Isolamento

- Os protótipos devem ser versionados no Git; não estão no `.gitignore`.
- [tsconfig.json](../../tsconfig.json) exclui este diretório da descoberta automática, inclusive para futuras exportações TypeScript. Importações explícitas poderiam reintroduzir arquivos no programa; por isso a aplicação não deve importar protótipos.
- [eslint.config.mjs](../../eslint.config.mjs) ignora o diretório inteiro sem reduzir a análise de `src/`.
- [globals.css](../../src/app/globals.css) usa `@source not` para impedir que as classes exportadas alimentem o CSS da aplicação.
- O diretório está fora de `src/app/` e `public/`; não é uma rota nem um recurso servido automaticamente pelo Next.js. Não o adicione a entrypoints, cópias de assets, testes ou artefatos de publicação.
- Não há configuração dedicada de testes nem pipeline de CI/CD versionado para ajustar nesta etapa. Futuras configurações devem manter essa separação.

Consulte o [índice geral](../README.md) e o [índice documental](../docs/README.md) para requisitos, prompts e demais artefatos.
