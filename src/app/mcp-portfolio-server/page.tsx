import type { Metadata } from "next";
import { ModulePage } from "@/components/ModulePage";
import { mcpPortfolioServer } from "@/data/modules";

export const metadata: Metadata = {
  title: `${mcpPortfolioServer.name} — ${mcpPortfolioServer.subtitle}`,
  description: mcpPortfolioServer.description,
};

export default function McpPortfolioServerPage() {
  return <ModulePage module={mcpPortfolioServer} />;
}
