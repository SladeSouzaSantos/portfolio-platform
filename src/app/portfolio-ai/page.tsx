import type { Metadata } from "next";
import { ModulePage } from "@/components/ModulePage";
import { portfolioAi } from "@/data/modules";

export const metadata: Metadata = {
  title: `${portfolioAi.name} — ${portfolioAi.subtitle}`,
  description: portfolioAi.description,
};

export default function PortfolioAiPage() {
  return <ModulePage module={portfolioAi} />;
}
