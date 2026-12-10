# Briefing de design — MCP Portfolio Console — Developer Console

**Módulo 02 — Design System e Design Tokens**  
**Status:** proposta visual para aprovação; não é implementação.

## Direção de marca

Precisão, controle operacional e legibilidade de dados técnicos. A interface é administrativa e protegida; prioriza Developer Experience em vez de métricas decorativas. O tema inicial sugerido é dark, com light disponível e preferência do usuário respeitada.

| Token semântico de marca | Light | Dark |
|---|---|---|
| Primary / ação principal | #0E7490 | #67E8F9 |
| Primary hover | #155E75 | #A5F3FC |
| Primary foreground | #FFFFFF | #0F172A |
| Focus ring / links de marca | #0E7490 | #67E8F9 |

Escopo de marca: `[data-module="mcp-console"]`. Aplicar o destaque a ações principais, seleção, links e foco, com contraste adequado; não preencher toda a interface com a cor da marca.

## Base visual compartilhada — Portfolio Platform

Consulte o [briefing global do Design System](../../design-system/design-briefing-global.md), fonte única da base visual compartilhada, incluindo paleta neutra, feedback semântico, temas, tipografia, espaçamento e acessibilidade. As definições específicas deste produto permanecem abaixo e na direção de marca.

## Aplicação ao produto

Use layout de console compacto com navegação lateral, explorer, parâmetros e resultado; painéis adaptáveis, com alternativa por abas/empilhamento em telas pequenas. Editor JSON, caminhos de validação, IDs e duração observada em Geist Mono; texto de interface 14–16px; tabelas e editores com navegação por teclado. Syntax highlighting com contraste, sem confundir cores de sintaxe com status de execução. Não exponha credenciais nem resultados privados por padrão.

Estados: disconnected neutro, connecting/initializing informativos, conexão confirmada com sucesso apenas no escopo da sessão, descoberta e execução independentes. Catálogo vazio e filtro vazio são estados distintos; resultado vazio válido é execução bem-sucedida, não erro. HTTP 200 não implica sucesso da ferramenta; erro JSON-RPC/isError deve ser visualmente explícito. Schema incompatível, catálogo desatualizado, truncamento e resultado desconhecido devem possuir tratamento próprio; timeout não confirma cancelamento remoto. Confirmação para operações autorizadas com efeitos, foco no diálogo e validação junto ao campo.

Rastreabilidade: MCP-R06, MCP-R09–MCP-R15; MCP-S03–MCP-S30. Exemplos: MCP_CONNECTED, MCP_DISCOVERY_ERROR, MCP_SCHEMA_VALIDATION_ERROR, MCP_RESULT_EMPTY, MCP_EXECUTION_TIMEOUT, MCP_EXECUTION_UNKNOWN, MCP_RESULT_TRUNCATED, MCP_RESULT_SUCCESS. Fonte: requirements_mcp-portfolio-server.md e catálogo MCP_ (85 entradas).

## Entregável desta aula

Briefing textual de branding para o Design Tokens Generator. Wireframes, componentes, código de aplicação e integração com os backends são etapas posteriores. As decisões de cor e tipografia são propostas novas, não especificações extraídas literalmente dos requisitos.
