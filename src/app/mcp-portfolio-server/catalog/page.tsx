import type { Metadata } from "next";
import Link from "next/link";
import { ConsoleIcon } from "@/components/mcp-console/ConsoleIcon";
import { DiscoveredCatalog } from "@/components/mcp-console/DiscoveredCatalog";
import text from "@/utils/mcp-console.pt-BR.json";
import { consoleMono, consoleSans } from "../fonts";
import "../console.css";

export const metadata: Metadata = { title: text.discovery.title };

export default function McpCatalogPage() {
  return <div data-module="mcp-console" className={`${consoleSans.variable} ${consoleMono.variable} space-y-ds-lg font-sans [overflow-wrap:anywhere]`}>
    <header className="mcp-heading">
      <div>
        <p className="flex items-center gap-ds-sm font-mono text-caption font-medium text-primary"><ConsoleIcon name="terminal" />{text.name}</p>
        <h1 id="page-title" className="mt-ds-xs text-heading-md font-semibold sm:text-heading-lg">{text.discovery.title}</h1>
      </div>
      <Link href="/mcp-portfolio-server" className="mcp-button">{text.discovery.back}</Link>
    </header>
    <DiscoveredCatalog />
  </div>;
}
