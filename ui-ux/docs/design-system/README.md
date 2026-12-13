# Design System global — Portfolio Platform

## Padrões implementados

- [Tooltips compartilhados](tooltips.md): aparência, movimento, acessibilidade, Portal, top layer e aplicação global.

Os registros abaixo preservam o contexto da etapa documental original; o padrão acima documenta a implementação atual.

**Etapa:** Módulo 02 — Design System e Design Tokens. **Status:** proposta documental; tokens e identidade visual ainda não implementados.

O [briefing global](design-briefing-global.md) é a fonte única de identidade compartilhada, paleta neutra, feedback semântico, tipografia, espaçamento, bordas, raios, elevação, iconografia, estados, movimento, responsividade, acessibilidade e convenções de temas/tokens.

## Fontes e responsabilidades

| Fonte | Responsabilidade |
|---|---|
| [Briefing global](design-briefing-global.md) | Fundamentos comuns e regras de escopo |
| [Home — Product Hub](../portfolio-platform/docs/design-briefing-home.md) | Apresentação do ecossistema e navegação neutra |
| [Portfolio AI](../portfolio-ai/docs/design-briefing-portfolio-ai.md) | Marca índigo, experiência pública e leitura conversacional |
| [MCP Portfolio Server](../mcp-portfolio-server/docs/design-briefing-mcp-console.md) | Marca ciano, console técnico e densidade operacional |
| [Portfolio Knowledge Service](../portfolio-knowledge-service/docs/design-briefing-knowledge-studio.md) | Marca esmeralda, governança e gestão do catálogo |
| [06 — Design Tokens Generator](../instructions/system/06-design-tokens-generator.md) | Contrato de geração futura de uma única folha CSS a partir das cinco fontes |

## Fonte única e reprodução futura

Consulte o [índice central](../README.md) para a sequência da disciplina. Na atividade futura de tokens, forneça o prompt 06 e as cinco fontes da tabela. As bases globais pertencem a este diretório; não copie suas tabelas para os três produtos. As paletas de marca permanecem nos briefings individuais. A Home referencia essas marcas sem redefini-las.

O layout compartilhado utiliza os tokens neutros; `data-theme` terá escopo global no `html`, e `data-module` limitará cada marca ao respectivo wrapper. Os atributos estão previstos no design, sem implantação nesta tarefa. O estado atual da aplicação continua documentado no [README da raiz](../../../README.md).

## Preservação e pontos de revisão

Os três trechos de base visual foram comparados e eram idênticos. Os valores extraídos foram mantidos; os complementos neutros de hover e foco foram fornecidos para a Home nesta etapa. As definições específicas e sua rastreabilidade continuam nos briefings de cada produto.

A diferença de tipografia entre discovery e design, os valores ainda não especificados e a limitação da checagem de compatibilidade estão registrados no briefing global. Conflitos futuros devem ser encaminhados à revisão, sem decisões arbitrárias. Esta organização não aprova automaticamente propostas nem comprova acessibilidade ou disponibilidade de contratos.

Nenhum CSS, tema, fonte, componente, catálogo ou integração foi gerado ou modificado nesta refatoração.
