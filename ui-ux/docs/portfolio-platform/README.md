# Portfolio Platform — Home do ecossistema

**Etapa:** Módulo 02 — Design System e Design Tokens. **Status:** proposta de design; a estrutura semântica da Fase 01 já existe, mas a identidade visual proposta não foi implementada.

A página principal é um Product Hub: apresenta o ecossistema e direciona visitantes aos três produtos conforme suas responsabilidades e públicos. Não é um quarto backend, um módulo funcional independente ou um dashboard administrativo.

## Artefatos e referências

- [Briefing de design da Home](docs/design-briefing-home.md): direção de marca, hierarquia, acessibilidade e navegação.
- [Design System global](../design-system/design-briefing-global.md): fundamentos comuns e tokens neutros.
- [Índice central de UI/UX](../README.md): organização e reprodução das atividades.
- [Design Tokens Generator](../instructions/system/06-design-tokens-generator.md): contrato de geração futura com cinco fontes.
- [Página atual](../../../src/app/page.tsx), [layout compartilhado](../../../src/app/layout.tsx), [dados dos módulos](../../../src/data/modules.ts) e [catálogo da aplicação](../../../src/utils/pt-BR.json): contexto da implementação existente, consultado sem alterações.

## Produtos apresentados

| Destino existente | Produto | Público e natureza prevista |
|---|---|---|
| `/` | Portfolio Platform | Apresentação pública do ecossistema |
| `/portfolio-ai` | Portfolio AI — Intelligent Career Assistant | Recrutadores e gestores; experiência pública |
| `/mcp-portfolio-server` | MCP Portfolio Server — Developer Console | Desenvolvedores e operadores; natureza administrativa |
| `/portfolio-knowledge-service` | Portfolio Knowledge Service — Knowledge Studio | Gestores do catálogo; natureza administrativa |

Natureza administrativa não significa autenticação ou autorização já implementadas. Esses recursos dependem de etapas posteriores e contratos validados. A Home não apresenta dados privados nem tenta executar operações dos produtos.

## Manutenção

Atualize este briefing para decisões exclusivas da Home. Mudanças comuns devem ocorrer no briefing global; mudanças de marca, nos briefings dos produtos. Não criar cópias dos prompts 01, 02, 05 ou 06 neste diretório. Não criar ou mesclar catálogos para esta atividade. Textos e destinos devem continuar coerentes com os arquivos de contexto da aplicação.
