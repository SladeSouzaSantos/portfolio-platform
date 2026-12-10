import type { CareerQuestion } from "@/data/portfolio-ai-demo";

interface UserMessageProps {
  message: CareerQuestion;
}

export function UserMessage({ message }: UserMessageProps) {
  const authorId = `${message.id}-author`;

  return (
    <article
      aria-labelledby={authorId}
      className="space-y-ds-md"
    >
      <header className="text-muted-foreground">
        <h3 id={authorId} className="text-caption">{message.author}</h3>
      </header>
      <p className="whitespace-pre-wrap text-heading-md font-medium text-foreground">{message.text}</p>
    </article>
  );
}
