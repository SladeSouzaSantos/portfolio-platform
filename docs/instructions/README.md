# Orientação dos agentes por tarefa

Leia as instruções aplicáveis antes de planejar alterações. Este índice é o ponto de despacho referenciado pelo `AGENTS.md`; não redefine sua precedência nem copia suas regras.

| Tarefa | Instruções canônicas | Evidência de apoio |
|---|---|---|
| Integração Next.js/BFF, REST, MCP ou agente | [11 — Backend Integration Engineering](system/11-backend-integration-engineering.md) | [Arquitetura e inventário](../integration/README.md) |
| Sessão, acesso público/administrativo, identidade, credenciais ou exposição de dados | [12 — Security and Authentication Engineering](system/12-security-and-authentication-engineering.md), em conjunto com 11 | [Política de acesso](../integration/security-and-access.md) |
| Testes de contratos, integração, isolamento ou resiliência | [13 — Integration Testing Engineering](system/13-integration-testing-engineering.md), em conjunto com 11 e 12 | [Ambientes e validação](../integration/environments-and-testing.md) |
| Interface, componentes, conteúdo ou motion | [Índice UI/UX](../../ui-ux/docs/README.md), [07 — Acessibilidade](../../ui-ux/docs/instructions/system/07-a11y-component-generator.md), [10 — Motion](../../ui-ux/docs/instructions/system/10-motion-experience-engineering.md) | Briefings, requisitos e tokens existentes |

As instruções 11–13 regem as futuras implementações autorizadas. Na Fase 0, seus critérios geram decisões e pendências documentais: não iniciar implementação, provisionamento, autenticação ou chamadas de negócio para satisfazê-los automaticamente.

Use o [acompanhamento de tarefas](../integration/TASKS.md) durante a execução das instruções 11–13. Registre critérios, validações e aprovações por tarefa e atualize o checkpoint após cada subtarefa significativa. Ao retomar uma sessão, confirme o registro com Git e com o ambiente em execução.
