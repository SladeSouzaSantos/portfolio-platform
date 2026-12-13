# Briefing de design — Portfolio Knowledge Studio — Knowledge Management Platform

**Módulo 02 — Design System e Design Tokens**  
**Status:** proposta visual para aprovação; não é implementação.

## Direção de marca

Organização, confiabilidade, governança e rastreabilidade. A interface oferece consulta pública e administração protegida, voltadas ao catálogo estruturado e suas evidências. Conforme a política atualizada em 13/12/2026, o visitante consulta somente informações públicas; o Login é necessário para a administração, não para a consulta pública. O tema inicial sugerido é light, com dark disponível e preferência do usuário respeitada.

| Token semântico de marca | Light | Dark |
|---|---|---|
| Primary / ação principal | #047857 | #6EE7B7 |
| Primary hover | #065F46 | #A7F3D0 |
| Primary foreground | #FFFFFF | #0F172A |
| Focus ring / links de marca | #047857 | #6EE7B7 |

Escopo de marca: `[data-module="knowledge-studio"]`. Aplicar o destaque a ações principais, seleção, links e foco, com contraste adequado; não preencher toda a interface com a cor da marca.

## Base visual compartilhada — Portfolio Platform

Consulte o [briefing global do Design System](../../design-system/design-briefing-global.md), fonte única da base visual compartilhada, incluindo paleta neutra, feedback semântico, temas, tipografia, espaçamento e acessibilidade. As definições específicas deste produto permanecem abaixo e na direção de marca.

## Aplicação ao produto

O cabeçalho interno reúne o contexto de acesso e Login, ou identificação da sessão administrativa e Logout. A autenticação usa superfície neutra com acento esmeralda, labels permanentes, ajuda contextual, visualização da senha e validação localizada. Loading, erro, acesso não autorizado e expiração são distinguíveis sem depender apenas de cor. A demonstração deve ser explicitamente rotulada e não receber um selo que sugira proteção real. A política de consulta deve ser consistente nos indicadores, listas, inspeções e relações. Formulários e confirmações administrativas sem contratos permanecem prévias, sem anunciar salvamento.

Use layout administrativo com sidebar recolhível, indicadores objetivos, filtros, tabelas legíveis, detalhes por abas e formulários condicionais. Títulos 20–32px, corpo 14–16px, linhas de tabela confortáveis e números tabulares; IDs, hashes e versões em Geist Mono. Não use gráficos ou cards decorativos que inventem métricas. Tabelas devem ter cabeçalhos semânticos, alternativa responsiva e foco acessível. Ações destrutivas usam a cor de erro, confirmação contextual e consequência explícita; nunca verde apenas por ser a cor do módulo.

Estados: skeleton por painel; falha parcial preserva dados válidos; zero, ausente, desconhecido e não aplicável são distintos. Evidência declarada não equivale a verificação independente; diferenciar categoria, status acadêmico, visibilidade e nível de evidência por rótulo e ícone, não só cor. Conflito de edição e regra de integridade exigem feedback localizado. Diferenciar salvamento confirmado, geração de snapshot e ingestão confirmada. Propagação pendente e resultado de mutação desconhecido são alertas; falha confirmada é erro. Operação CRUD ou sincronização sem suporte não recebe ação enganosa. Confirmação de acesso não pode ser inferida de um badge.

Rastreabilidade: KS-R02–KS-R05, KS-R08, KS-R13, KS-R16–KS-R17; KS-S04–KS-S36. Exemplos: KS_DASHBOARD_PARTIAL_ERROR, KS_VALUE_UNKNOWN, KS_EVIDENCE_DECLARED, KS_SAVE_VERSION_CONFLICT, KS_SAVE_UNKNOWN, KS_SAVE_SUCCESS, KS_GENERATION_SUCCESS, KS_PROPAGATION_SUCCESS. Fonte: requirements_portfolio-knowledge-service.md e catálogo KS_ (144 entradas).

## Decisão de movimento — 13/12/2026

Nas áreas internas, adotar **Modular Assembly Transition**: desmontagem aleatória de unidades estruturais reais, troca somente com conteúdo oculto e montagem progressiva, com títulos/estrutura antes de indicadores e painéis. A montagem é mais lenta que a desmontagem, com pequenas variações de escala, posição e opacidade. Tabelas são unidades inteiras. Sidebar, Header, Footer e fundo permanecem estáveis; teclado e movimento reduzido dispensam a animação. Essa decisão substitui o vórtice; [documentação e evidências](../../../prototypes/portfolio-knowledge-service/modular-assembly/README.md) distinguem implementação atual e histórico.

## Entregável desta aula

Briefing textual de branding para o Design Tokens Generator. Wireframes, componentes, código de aplicação e integração com os backends são etapas posteriores. As decisões de cor e tipografia são propostas novas, não especificações extraídas literalmente dos requisitos.
