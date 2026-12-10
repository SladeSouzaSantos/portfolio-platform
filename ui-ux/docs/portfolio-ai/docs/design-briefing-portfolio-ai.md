# Briefing de design — Portfolio AI — Intelligent Career Assistant

**Módulo 02 — Design System e Design Tokens**  
**Status:** proposta visual para aprovação; não é implementação.

## Direção de marca

Inteligência, credibilidade, proximidade e competência profissional. A experiência é pública, direcionada a recrutadores e gestores, com foco na leitura e na conversa; não deve parecer um dashboard técnico. O tema inicial sugerido é light, com dark disponível e preferência do usuário respeitada.

| Token semântico de marca | Light | Dark |
|---|---|---|
| Primary / ação principal | #4338CA | #A5B4FC |
| Primary hover | #3730A3 | #C7D2FE |
| Primary foreground | #FFFFFF | #0F172A |
| Focus ring / links de marca | #4338CA | #A5B4FC |

Escopo de marca: `[data-module="portfolio-ai"]`. Aplicar o destaque a ações principais, seleção, links e foco, com contraste adequado; não preencher toda a interface com a cor da marca.

## Base visual compartilhada — Portfolio Platform

Consulte o [briefing global do Design System](../../design-system/design-briefing-global.md), fonte única da base visual compartilhada, incluindo paleta neutra, feedback semântico, temas, tipografia, espaçamento e acessibilidade. As definições específicas deste produto permanecem abaixo e na direção de marca.

## Aplicação ao produto

Use um layout editorial e conversacional, com área de leitura confortável (aproximadamente 720–800px em desktop), composer visível, perguntas sugeridas e histórico recolhível somente quando suportado. Títulos 24–40px; texto de respostas 16px e entrelinha generosa. Diferencie mensagens do recrutador e assistente por estrutura e rótulo, sem depender da cor. Tabelas e código com rolagem interna, links seguros e foco preservado. Cards e referências somente quando disponibilizados pelo contrato.

Estados: espera indeterminada e demora prolongada com indicador discreto; não inventar porcentagem ou etapa interna. Ausência de evidência e pergunta fora de escopo são estados informativos, não erros por padrão. Resposta degradada ou contexto limitado são alertas; falha de rede, bloqueio e erro de renderização usam feedback de erro. Timeout ou resultado remoto desconhecido precisa de linguagem de incerteza, não cancelamento confirmado. Sucesso de resposta não significa comprovação independente de toda afirmação. Evite toast para cada resposta; feedback localizado é preferível.

Rastreabilidade: AI-R03, AI-R04, AI-R06, AI-R12; AI-S01–AI-S23. Exemplos do catálogo: AI_RESPONSE_LOADING, AI_RESPONSE_DELAYED, AI_RESPONSE_TIMEOUT, AI_RESPONSE_UNKNOWN, AI_NO_EVIDENCE, AI_RESPONSE_DEGRADED, AI_POLICY_BLOCKED, AI_RESPONSE_SUCCESS. Fonte: requirements_portfolio-ai.md e catálogo AI_ (58 entradas).

## Entregável desta aula

Briefing textual de branding para o Design Tokens Generator. Wireframes, componentes, código de aplicação e integração com os backends são etapas posteriores. As decisões de cor e tipografia são propostas novas, não especificações extraídas literalmente dos requisitos.
