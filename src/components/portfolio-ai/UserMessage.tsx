import type { CareerQuestion } from "@/data/portfolio-ai-demo";
import { AssistantIcon } from "./AssistantIcon";

interface UserMessageProps {
  message: CareerQuestion;
}

export function UserMessage({ message }: UserMessageProps) {
  const authorId = `${message.id}-author`;

  return (
    <article
      aria-labelledby={authorId}
      className="ms-auto w-fit max-w-full rounded-overlay border-border bg-surface p-ds-lg shadow-raised [border-width:var(--ds-border-width)] sm:max-w-[calc(100%-var(--ds-space-3xl))] sm:p-ds-xl"
    >
      <header className="mb-ds-md flex items-center gap-ds-sm text-muted-foreground">
        <AssistantIcon name="user" />
        <h3 id={authorId} className="text-caption font-medium">{message.author}</h3>
      </header>
      <p className="whitespace-pre-wrap text-body-lg text-foreground">{message.text}</p>
    </article>
  );
}
