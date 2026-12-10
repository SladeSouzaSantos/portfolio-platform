import type { CareerConversation } from "@/data/portfolio-ai-demo";
import messages from "@/utils/pt-BR.json";
import { AssistantMessage } from "./AssistantMessage";
import { UserMessage } from "./UserMessage";

interface ConversationProps {
  conversation: CareerConversation;
}

export function Conversation({ conversation }: ConversationProps) {
  const titleId = `${conversation.id}-title`;

  return (
    <section aria-labelledby={titleId} data-state={conversation.status} className="space-y-ds-xl">
      <h2 id={titleId} className="text-caption font-medium text-muted-foreground">
        {messages.AI_CONVERSATION_TITLE}
      </h2>
      <UserMessage message={conversation.question} />
      <AssistantMessage response={conversation.response} />
    </section>
  );
}
