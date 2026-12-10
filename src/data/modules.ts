import messages from "@/utils/pt-BR.json";

export interface PortfolioModule {
  href: string;
  dataModule: "portfolio-ai" | "mcp-console" | "knowledge-studio";
  name: string;
  subtitle: string;
  description: string;
  accessLabel: string;
  accessType: string;
  audience: string;
}

export const portfolioAi: PortfolioModule = {
  href: "/portfolio-ai",
  dataModule: "portfolio-ai",
  name: messages.AI_NAME,
  subtitle: messages.AI_SUBTITLE,
  description: messages.AI_DESCRIPTION,
  accessLabel: messages.AI_ACCESS_LINK,
  accessType: messages.PLATFORM_PUBLIC_ACCESS,
  audience: messages.AI_AUDIENCE,
};

export const mcpPortfolioServer: PortfolioModule = {
  href: "/mcp-portfolio-server",
  dataModule: "mcp-console",
  name: messages.MCP_NAME,
  subtitle: messages.MCP_SUBTITLE,
  description: messages.MCP_DESCRIPTION,
  accessLabel: messages.MCP_ACCESS_LINK,
  accessType: messages.PLATFORM_ADMINISTRATIVE_ACCESS,
  audience: messages.MCP_AUDIENCE,
};

export const portfolioKnowledgeService: PortfolioModule = {
  href: "/portfolio-knowledge-service",
  dataModule: "knowledge-studio",
  name: messages.KS_NAME,
  subtitle: messages.KS_SUBTITLE,
  description: messages.KS_DESCRIPTION,
  accessLabel: messages.KS_ACCESS_LINK,
  accessType: messages.PLATFORM_ADMINISTRATIVE_ACCESS,
  audience: messages.KS_AUDIENCE,
};

export const modules: readonly PortfolioModule[] = [
  portfolioAi,
  mcpPortfolioServer,
  portfolioKnowledgeService,
];
