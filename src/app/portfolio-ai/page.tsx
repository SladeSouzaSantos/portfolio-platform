import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CareerAssistant, CareerWorkspace } from "@/components/portfolio-ai/CareerAssistant";
import { ConversationTrial } from "@/components/portfolio-ai/ConversationTrial";
import { portfolioAi } from "@/data/modules";
import { demoConversation } from "@/data/portfolio-ai-demo";
import { isPublicChatTestEnabled } from "@/server/config/environment";

export const metadata: Metadata = {
  title: `${portfolioAi.name} — ${portfolioAi.subtitle}`,
  description: portfolioAi.description,
};

export default function PortfolioAiPage() {
  return <Suspense><PortfolioAiConversation /></Suspense>;
}

async function PortfolioAiConversation() {
  await connection();
  if (isPublicChatTestEnabled()) {
    return <CareerWorkspace connected><ConversationTrial connected /></CareerWorkspace>;
  }
  return <CareerAssistant conversation={demoConversation} />;
}
