import { careerMono, careerSans } from "@/app/portfolio-ai/fonts";
import type { ReactNode } from "react";
import type { CareerConversation } from "@/data/portfolio-ai-demo";
import { CareerContext } from "./CareerContext";
import { CareerMotion } from "./CareerMotion";
import { Conversation } from "./Conversation";
import { DemoConversationFlow } from "./DemoConversationFlow";

interface CareerAssistantProps {
  conversation: CareerConversation;
}

export function CareerWorkspace({ children, trial = false, connected = false }: { children: ReactNode; trial?: boolean; connected?: boolean }) {
  return (
    <CareerMotion
      kind="workspace"
      className={`${careerSans.variable} ${careerMono.variable} mx-auto grid w-full max-w-[calc(var(--ds-space-4xl)*12)] gap-ds-2xl font-sans [overflow-wrap:anywhere] lg:-mt-ds-lg xl:max-w-[calc(var(--ds-space-4xl)*18)] xl:grid-cols-[minmax(0,1fr)_minmax(0,min(70%,calc(var(--ds-space-4xl)*12)))] xl:items-start xl:gap-ds-4xl`}
    >
      <CareerContext trial={trial} connected={connected} />
      {children}
    </CareerMotion>
  );
}

export function CareerAssistant({ conversation }: CareerAssistantProps) {
  return <CareerWorkspace>
    <DemoConversationFlow question={conversation.question.text}>
      <Conversation conversation={conversation} />
    </DemoConversationFlow>
  </CareerWorkspace>;
}
