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

- Consulte [docs/ui-ux/README.md](docs/ui-ux/README.md) antes de alterar artefatos de UI/UX; os prompts 01, 02, 05 e 06 são canônicos em `docs/ui-ux/instructions/`.
- Use o [briefing global](docs/ui-ux/design-system/design-briefing-global.md) como fonte única das decisões visuais compartilhadas e o [briefing da Home](docs/ui-ux/portfolio-platform/docs/design-briefing-home.md) para o Product Hub.
- Consulte os [briefings de Portfolio AI](docs/ui-ux/portfolio-ai/docs/design-briefing-portfolio-ai.md), [MCP Portfolio Server](docs/ui-ux/mcp-portfolio-server/docs/design-briefing-mcp-console.md) e [Portfolio Knowledge Service](docs/ui-ux/portfolio-knowledge-service/docs/design-briefing-knowledge-studio.md) para marca e contexto específicos. Preserve os prompts 03/04, requisitos, diagramas e catálogos locais de cada produto.
- Distinga propostas documentais de recursos implementados. Não gere CSS, catálogos, temas, componentes ou integrações ao executar somente manutenção documental; mantenha intactos os blocos automáticos do Next.js acima.
