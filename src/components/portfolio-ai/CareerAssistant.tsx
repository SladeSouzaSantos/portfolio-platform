import { careerMono, careerSans } from "@/app/portfolio-ai/fonts";
import type { CareerConversation } from "@/data/portfolio-ai-demo";
import { CareerContext } from "./CareerContext";
import { Conversation } from "./Conversation";
import { DemoConversationFlow } from "./DemoConversationFlow";

interface CareerAssistantProps {
  conversation: CareerConversation;
}

export function CareerAssistant({ conversation }: CareerAssistantProps) {
  // Centraliza a composição desktop no viewport sem alterar o main compartilhado.
  return (
    <div
      data-module="portfolio-ai"
      className={`${careerSans.variable} ${careerMono.variable} mx-auto grid w-full max-w-[calc(var(--ds-space-4xl)*12)] gap-ds-2xl font-sans [overflow-wrap:anywhere] lg:-mt-ds-lg xl:relative xl:left-1/2 xl:mx-0 xl:w-[calc(100vw-var(--ds-space-4xl)*2)] xl:max-w-[calc(var(--ds-space-4xl)*20+var(--ds-space-2xl))] xl:-translate-x-1/2 xl:grid-cols-[minmax(0,1fr)_minmax(0,min(70%,calc(var(--ds-space-4xl)*12)))] xl:items-start xl:gap-ds-4xl`}
    >
      <CareerContext />
      <DemoConversationFlow question={conversation.question.text}>
        <Conversation conversation={conversation} />
      </DemoConversationFlow>

    </div>
  );
}
