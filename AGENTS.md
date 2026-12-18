<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->


## Referências documentais de UI/UX

- Consulte o [índice geral de UI/UX](ui-ux/README.md) e o [índice documental](ui-ux/docs/README.md) antes de alterar artefatos; os prompts 01, 02, 05, 06 e 07 são canônicos em `ui-ux/docs/instructions/`.
- Use o [briefing global](ui-ux/docs/design-system/design-briefing-global.md) como fonte única das decisões visuais compartilhadas e o [briefing da Home](ui-ux/docs/portfolio-platform/docs/design-briefing-home.md) para o Product Hub.
- Consulte os [briefings de Portfolio AI](ui-ux/docs/portfolio-ai/docs/design-briefing-portfolio-ai.md), [MCP Portfolio Server](ui-ux/docs/mcp-portfolio-server/docs/design-briefing-mcp-console.md) e [Portfolio Knowledge Service](ui-ux/docs/portfolio-knowledge-service/docs/design-briefing-knowledge-studio.md) para marca e contexto específicos. Preserve os prompts 03/04, requisitos, diagramas e catálogos locais de cada produto.
- Mantenha exportações e recursos originais em [ui-ux/prototypes/](ui-ux/prototypes/README.md), organizados por produto e ferramenta. São referências visuais versionadas, excluídas da descoberta do TypeScript, ESLint e Tailwind; não as importe em `src/` nem as copie para `public/` sem uma tarefa de implementação e revisão explícita.
- Distinga propostas documentais de recursos implementados. Não gere CSS, catálogos, temas, componentes ou integrações ao executar somente manutenção documental; mantenha intactos os blocos automáticos do Next.js acima.

## Orientação de engenharia e integração

Consulte o [índice de instruções por tarefa](docs/instructions/README.md) para integração BFF, segurança/autenticação e testes. O [inventário e as decisões da integração](docs/integration/README.md) registram referências, contratos e pendências; as instruções canônicas permanecem nos arquivos indicados pelo índice.

Para iniciar ou retomar uma integração, confronte o [acompanhamento de tarefas](docs/integration/TASKS.md) com as branches, revisões, diffs e recursos em execução. Atualize o checkpoint depois de cada subtarefa significativa, com o estado, a validação, as aprovações pendentes e a próxima ação.
