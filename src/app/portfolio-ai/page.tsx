import type { Metadata } from "next";
import { CareerAssistant } from "@/components/portfolio-ai/CareerAssistant";
import { portfolioAi } from "@/data/modules";
import { demoConversation } from "@/data/portfolio-ai-demo";

export const metadata: Metadata = {
  title: `${portfolioAi.name} — ${portfolioAi.subtitle}`,
  description: portfolioAi.description,
};

export default function PortfolioAiPage() {
  return <CareerAssistant conversation={demoConversation} />;
}
