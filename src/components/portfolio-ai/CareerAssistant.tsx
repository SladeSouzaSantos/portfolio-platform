import Link from "next/link";
import type { CareerConversation } from "@/data/portfolio-ai-demo";
import messages from "@/utils/pt-BR.json";
import { Conversation } from "./Conversation";
import { DemoConversationFlow } from "./DemoConversationFlow";

interface CareerAssistantProps {
  conversation: CareerConversation;
}

export function CareerAssistant({ conversation }: CareerAssistantProps) {
  return (
    <div
      data-module="portfolio-ai"
      className="mx-auto w-full max-w-[calc(var(--ds-space-4xl)*12)] space-y-ds-2xl [overflow-wrap:anywhere]"
    >
      <header className="border-border pb-ds-xl [border-block-end-width:var(--ds-border-width)]">
        <h1 id="page-title" className="text-heading-lg font-semibold text-foreground sm:text-heading-xl">
          {messages.AI_NAME}
        </h1>
        <p lang="en" className="mt-ds-sm text-body text-muted-foreground">
          {messages.AI_SUBTITLE}
        </p>
      </header>

      <aside
        aria-labelledby="career-demo-title"
        className="space-y-ds-sm rounded-panel border-border bg-surface p-ds-lg [border-width:var(--ds-border-width)]"
      >
        <h2 id="career-demo-title" className="text-body font-semibold text-primary">
          {messages.AI_DEMO_TITLE}
        </h2>
        <p className="text-caption text-muted-foreground">{messages.AI_DEMO_MESSAGE}</p>
      </aside>

      <DemoConversationFlow question={conversation.question.text}>
        <Conversation conversation={conversation} />
      </DemoConversationFlow>

      <Link
        href="/"
        className="inline-flex min-h-(--ds-target-min) items-center rounded-control text-caption font-medium text-link underline underline-offset-(--ds-focus-offset) hover:text-link-hover"
      >
        {messages.PLATFORM_BACK_TO_HOME}
      </Link>
    </div>
  );
}
