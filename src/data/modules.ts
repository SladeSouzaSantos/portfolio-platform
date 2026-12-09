import messages from "@/utils/pt-BR.json";

export interface PortfolioModule {
  href: string;
  name: string;
  subtitle: string;
  description: string;
  accessLabel: string;
}

export const portfolioAi: PortfolioModule = {
  href: "/portfolio-ai",
  name: messages.AI_NAME,
  subtitle: messages.AI_SUBTITLE,
  description: messages.AI_DESCRIPTION,
  accessLabel: messages.AI_ACCESS_LINK,
};

export const mcpPortfolioServer: PortfolioModule = {
  href: "/mcp-portfolio-server",
  name: messages.MCP_NAME,
  subtitle: messages.MCP_SUBTITLE,
  description: messages.MCP_DESCRIPTION,
  accessLabel: messages.MCP_ACCESS_LINK,
};

export const portfolioKnowledgeService: PortfolioModule = {
  href: "/portfolio-knowledge-service",
  name: messages.KS_NAME,
  subtitle: messages.KS_SUBTITLE,
  description: messages.KS_DESCRIPTION,
  accessLabel: messages.KS_ACCESS_LINK,
};

export const modules: readonly PortfolioModule[] = [
  portfolioAi,
  mcpPortfolioServer,
  portfolioKnowledgeService,
];
