import type { CareerQuestion } from "@/data/portfolio-ai-demo";

interface UserMessageProps {
  message: CareerQuestion;
}

export function UserMessage({ message }: UserMessageProps) {
  const authorId = `${message.id}-author`;

  return (
    <article
      data-user-message
      aria-labelledby={authorId}
      className="ms-auto w-fit max-w-[calc(100%-var(--ds-space-xl))] space-y-ds-sm sm:max-w-[calc(100%-var(--ds-space-4xl))]"
    >
      <header className="text-muted-foreground">
        <h3 id={authorId} className="text-caption text-end">{message.author}</h3>
      </header>
      <p data-conversation-focus tabIndex={-1} className="scroll-mt-ds-xl whitespace-pre-wrap rounded-panel rounded-ee-control bg-primary px-ds-lg py-ds-md text-body font-medium text-primary-foreground sm:px-ds-xl sm:py-ds-lg">{message.text}</p>
    </article>
  );
}
