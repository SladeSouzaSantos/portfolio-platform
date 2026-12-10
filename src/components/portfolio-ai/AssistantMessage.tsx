import { responseToPlainText, type CareerResponse } from "@/data/portfolio-ai-demo";
import messages from "@/utils/pt-BR.json";
import { AssistantIcon } from "./AssistantIcon";
import { CopyResponseButton } from "./CopyResponseButton";

interface AssistantMessageProps {
  response: CareerResponse;
}

export function AssistantMessage({ response }: AssistantMessageProps) {
  const authorId = `${response.id}-author`;

  return (
    <article
      aria-labelledby={authorId}
      className="rounded-overlay border-border bg-surface p-ds-lg text-surface-foreground shadow-raised [border-width:var(--ds-border-width)] sm:p-ds-2xl"
    >
      <header className="mb-ds-xl flex flex-wrap items-center justify-between gap-ds-lg border-border pb-ds-lg [border-block-end-width:var(--ds-border-width)]">
        <div className="flex items-center gap-ds-md">
          <span className="inline-flex size-(--ds-target-min) items-center justify-center rounded-card bg-muted text-primary">
            <AssistantIcon name="assistant" />
          </span>
          <div>
            <h3 id={authorId} className="text-body font-semibold">{response.author}</h3>
            <p className="text-caption text-muted-foreground">{messages.AI_RESPONSE_SUCCESS_TITLE}</p>
          </div>
        </div>
        <CopyResponseButton text={responseToPlainText(response)} />
      </header>

      <div className="space-y-ds-2xl text-body">
        <p className="whitespace-pre-wrap">{response.introduction}</p>
        {response.sections.map((section) => (
          <section key={section.id} aria-labelledby={`${response.id}-${section.id}`} className="space-y-ds-md">
            <h4 id={`${response.id}-${section.id}`} className="text-heading-sm font-semibold">
              {section.title}
            </h4>
            <p className="text-muted-foreground">{section.description}</p>
            <ul className="list-disc space-y-ds-sm ps-ds-xl marker:text-primary">
              {section.items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ))}
        <p className="border-border pt-ds-lg text-caption text-muted-foreground [border-block-start-width:var(--ds-border-width)]">
          {response.closing}
        </p>
      </div>
    </article>
  );
}
