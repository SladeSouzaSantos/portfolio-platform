import type { Metadata } from "next";
import { DeveloperConsole } from "@/components/mcp-console/DeveloperConsole";
import { mcpPortfolioServer } from "@/data/modules";
import { consoleMono, consoleSans } from "./fonts";
import "./console.css";

export const metadata: Metadata = {
  title: `${mcpPortfolioServer.name} — ${mcpPortfolioServer.subtitle}`,
  description: mcpPortfolioServer.description,
};

export default function McpPortfolioServerPage() {
  return <div data-module="mcp-console" className={`${consoleSans.variable} ${consoleMono.variable} font-sans`}><DeveloperConsole /></div>;
}
