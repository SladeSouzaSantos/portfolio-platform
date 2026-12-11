import type { CareerConversation } from "@/data/portfolio-ai-demo";
import messages from "@/utils/pt-BR.json";
import { AssistantMessage } from "./AssistantMessage";
import { UserMessage } from "./UserMessage";
import { CareerMotion } from "./CareerMotion";

interface ConversationProps {
  conversation: CareerConversation;
}

export function Conversation({ conversation }: ConversationProps) {
  const titleId = `${conversation.id}-title`;

  return (
    <section aria-labelledby={titleId} data-state={conversation.status}>
      <h2 id={titleId} className="sr-only">
        {messages.AI_CONVERSATION_TITLE}
      </h2>
      <CareerMotion kind="conversation" className="min-w-0">
        <ol role="list" className="flex list-none flex-col gap-ds-xl">
          <li className="flex justify-end"><UserMessage message={conversation.question} /></li>
          <li className="flex justify-start"><AssistantMessage response={conversation.response} /></li>
        </ol>
      </CareerMotion>
    </section>
  );
}
