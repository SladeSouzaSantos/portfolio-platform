import type { Metadata } from "next";
import { ModulePage } from "@/components/ModulePage";
import { portfolioKnowledgeService } from "@/data/modules";

export const metadata: Metadata = {
  title: `${portfolioKnowledgeService.name} — ${portfolioKnowledgeService.subtitle}`,
  description: portfolioKnowledgeService.description,
};

export default function PortfolioKnowledgeServicePage() {
  return <ModulePage module={portfolioKnowledgeService} />;
}
